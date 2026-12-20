<?php
/**
 * Waitlist: "notify me when it's back" for sold-out products, for the storefront.
 *
 * Uses WooCommerce's own Back in Stock Notifications (WooCommerce > Settings >
 * Products > Customer stock notifications). WooCommerce stores each sign-up,
 * one list per product or strength, and emails everyone on it when the product
 * is set back in stock. This file only lets the storefront reach it.
 *
 * Two routes, both for the storefront's server only (the bridge key, as for
 * every nvm/v1 route); a browser never calls WordPress:
 *   POST nvm/v1/voltera-waitlist/join    { product_id, email?, auth? }
 *   POST nvm/v1/voltera-waitlist/status  { auth? , email? }  -> product ids waited on
 *   POST nvm/v1/voltera-waitlist/leave   { product_id, auth?, email? }
 *
 * A new sign-up gets WooCommerce's own "You have joined the waitlist" email
 * (WooCommerce only sends it after a double opt-in click, which is off here).
 * Its "Unsubscribe" link, and the one in the back-in-stock email, point at
 * WordPress; storefront-redirect.php sends every WordPress page to the
 * storefront before WooCommerce reads the link, so the link is handled here
 * first and the shopper lands on the product with ?waitlist=left.
 * `auth` is the shopper's wp_auth cookie; when it is valid the sign-up belongs to
 * that account and uses its email.
 *
 * Never changes products, stock or orders. Rollback: delete this file and its
 * require_once line in voltera-commerce.php. Sign-ups already made stay in
 * WooCommerce's list and are still emailed by WooCommerce.
 */

defined( 'ABSPATH' ) || exit;

use Automattic\WooCommerce\Internal\StockNotifications\Frontend\SignupService;
use Automattic\WooCommerce\Internal\StockNotifications\Frontend\SignupResult;
use Automattic\WooCommerce\Internal\StockNotifications\Emails\EmailManager;
use Automattic\WooCommerce\Internal\StockNotifications\Factory;
use Automattic\WooCommerce\Internal\StockNotifications\Notification;
use Automattic\WooCommerce\Internal\StockNotifications\Enums\NotificationStatus;
use Automattic\WooCommerce\Internal\StockNotifications\Enums\NotificationCancellationSource;

final class Voltera_Waitlist {

	const LOG_SOURCE = 'voltera-waitlist';

	public static function boot(): void {
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
		// Before storefront-redirect.php (template_redirect, priority 0).
		add_action( 'template_redirect', array( self::class, 'email_unsubscribe' ), -10 );
	}

	public static function routes(): void {
		if ( ! class_exists( 'NVM_Headless_Bridge' ) ) return;
		register_rest_route(
			'nvm/v1',
			'/voltera-waitlist/join',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'join' ),
				'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
			)
		);
		register_rest_route(
			'nvm/v1',
			'/voltera-waitlist/leave',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'leave' ),
				'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
			)
		);
		register_rest_route(
			'nvm/v1',
			'/voltera-waitlist/status',
			array(
				'methods'             => 'POST',
				'callback'            => array( self::class, 'status' ),
				'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
			)
		);
	}

	/** The signed-in shopper from their wp_auth cookie, or 0. */
	private static function user_id( $auth ): int {
		$auth = is_string( $auth ) ? $auth : '';
		if ( '' === $auth ) return 0;
		$id = (int) wp_validate_auth_cookie( $auth, 'logged_in' );
		if ( $id && class_exists( 'NVM_Access_Policy' ) && NVM_Access_Policy::user_denied( $id ) ) return 0;
		return $id;
	}

	public static function join( WP_REST_Request $request ) {
		try {
			if ( ! class_exists( SignupService::class ) || ! function_exists( 'wc_get_container' ) ) {
				return self::reply( 'unavailable', 503 );
			}
			$product_id = absint( $request->get_param( 'product_id' ) );
			$user_id    = self::user_id( $request->get_param( 'auth' ) );
			$email      = sanitize_email( (string) $request->get_param( 'email' ) );
			if ( $user_id && '' === $email ) {
				$user  = get_userdata( $user_id );
				$email = $user ? (string) $user->user_email : '';
			}
			if ( ! $product_id ) return self::reply( 'invalid_product', 400 );
			if ( '' === $email || ! is_email( $email ) ) return self::reply( 'invalid_email', 400 );

			$product = wc_get_product( $product_id );
			if ( ! $product ) return self::reply( 'invalid_product', 404 );
			if ( $product->is_in_stock() ) return self::reply( 'in_stock', 409 );

			// WooCommerce limits guests per IP address, and every request here comes from the
			// storefront's server: one shopper would block everyone for 30 seconds. The
			// storefront limits each shopper's own IP instead (src/app/api/waitlist), so only
			// the per-email limit is kept here.
			$no_ip_limit = static function ( $options ) {
				$options                 = is_array( $options ) ? $options : array();
				$options['client_delay'] = 0;
				return $options;
			};
			add_filter( 'woocommerce_customer_stock_notifications_signup_rate_limit_options', $no_ip_limit );
			try {
				$result = wc_get_container()->get( SignupService::class )->signup( $product_id, $user_id, $email );
			} finally {
				remove_filter( 'woocommerce_customer_stock_notifications_signup_rate_limit_options', $no_ip_limit );
			}
			if ( is_wp_error( $result ) ) {
				$code = (string) $result->get_error_code();
				return self::reply( false !== strpos( $code, 'rate' ) ? 'rate_limited' : 'failed', false !== strpos( $code, 'rate' ) ? 429 : 400, $code );
			}
			if ( $result instanceof SignupResult ) {
				$code = (string) $result->get_code();
				// Joined now, or already on the list: either way the shopper is waiting.
				$already = false !== strpos( $code, 'already' );
				if ( ! $already ) self::send_joined_email( $result->get_notification() );
				return self::reply( $already ? 'already_joined' : 'joined', 200 );
			}
			return self::reply( 'failed', 400 );
		} catch ( \Throwable $e ) {
			self::log( 'Join failed: ' . $e->getMessage() );
			return self::reply( 'failed', 500 );
		}
	}

	/** WooCommerce's "You have joined the waitlist" email. A failure never undoes the sign-up. */
	private static function send_joined_email( $notification ): void {
		try {
			if ( $notification instanceof Notification && class_exists( EmailManager::class ) ) {
				wc_get_container()->get( EmailManager::class )->send_verified_email( $notification );
			}
		} catch ( \Throwable $e ) {
			self::log( 'Joined email not sent: ' . $e->getMessage() );
		}
	}

	/** Cancel this shopper's sign-up for one product, from the storefront. */
	public static function leave( WP_REST_Request $request ) {
		try {
			global $wpdb;
			$product_id = absint( $request->get_param( 'product_id' ) );
			$user_id    = self::user_id( $request->get_param( 'auth' ) );
			$email      = sanitize_email( (string) $request->get_param( 'email' ) );
			if ( $user_id && '' === $email ) {
				$user  = get_userdata( $user_id );
				$email = $user ? (string) $user->user_email : '';
			}
			if ( ! $product_id || ( ! $user_id && '' === $email ) ) return self::reply( 'invalid_request', 400 );
			$table = $wpdb->prefix . 'wc_stock_notifications';
			$ids   = $wpdb->get_col(
				$wpdb->prepare(
					"SELECT id FROM {$table} WHERE product_id = %d AND status IN ('active','pending') AND ( ( user_id > 0 AND user_id = %d ) OR ( user_email <> '' AND user_email = %s ) )", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
					$product_id,
					$user_id,
					strtolower( $email )
				)
			);
			foreach ( $ids as $id ) self::cancel( Factory::get_notification( (int) $id ) );
			return self::reply( 'left', 200 );
		} catch ( \Throwable $e ) {
			self::log( 'Leave failed: ' . $e->getMessage() );
			return self::reply( 'failed', 500 );
		}
	}

	private static function cancel( $notification ): void {
		if ( ! $notification instanceof Notification ) return;
		if ( ! in_array( $notification->get_status(), array( NotificationStatus::ACTIVE, NotificationStatus::PENDING ), true ) ) return;
		$notification->set_status( NotificationStatus::CANCELLED );
		$notification->set_cancellation_source( NotificationCancellationSource::USER );
		$notification->set_date_cancelled( time() );
		$notification->save();
	}

	/** The email's "Unsubscribe" link: cancel, then show the product on the storefront. */
	public static function email_unsubscribe(): void {
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- the link carries its own secret key.
		if ( ! isset( $_GET['notification_id'], $_GET['email_link_action_key'], $_GET['email_link_action'] ) ) return;
		if ( 'unsubscribe' !== sanitize_key( wp_unslash( $_GET['email_link_action'] ) ) ) return;
		$id  = absint( wp_unslash( $_GET['notification_id'] ) );
		$key = sanitize_text_field( wp_unslash( $_GET['email_link_action_key'] ) );
		// phpcs:enable
		$state = 'invalid';
		$slug  = '';
		try {
			$notification = class_exists( Factory::class ) ? Factory::get_notification( $id ) : null;
			if ( $notification instanceof Notification && $notification->check_unsubscribe_key( $key ) ) {
				$product = wc_get_product( $notification->get_product_id() );
				if ( $product ) {
					$parent = $product->get_parent_id() ? wc_get_product( $product->get_parent_id() ) : $product;
					$slug   = $parent ? $parent->get_slug() : '';
				}
				self::cancel( $notification );
				$state = 'left';
			}
		} catch ( \Throwable $e ) {
			self::log( 'Email unsubscribe failed: ' . $e->getMessage() );
		}
		$base = class_exists( 'NVM_Headless_Bridge' ) && NVM_Headless_Bridge::frontend_url() ? untrailingslashit( NVM_Headless_Bridge::frontend_url() ) : 'https://www.volterasciences.com';
		$path = '' !== $slug ? '/products/' . rawurlencode( $slug ) : '/shop';
		wp_redirect( $base . $path . '?waitlist=' . $state, 302 ); // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- our own storefront.
		exit;
	}

	/** The product ids this shopper is waiting for (active or pending sign-ups). */
	public static function status( WP_REST_Request $request ) {
		try {
			global $wpdb;
			$user_id = self::user_id( $request->get_param( 'auth' ) );
			$email   = sanitize_email( (string) $request->get_param( 'email' ) );
			if ( $user_id && '' === $email ) {
				$user  = get_userdata( $user_id );
				$email = $user ? (string) $user->user_email : '';
			}
			if ( ! $user_id && '' === $email ) return rest_ensure_response( array( 'product_ids' => array() ) );
			$table = $wpdb->prefix . 'wc_stock_notifications';
			$ids   = $wpdb->get_col(
				$wpdb->prepare(
					"SELECT DISTINCT product_id FROM {$table} WHERE status IN ('active','pending') AND ( ( user_id > 0 AND user_id = %d ) OR ( user_email <> '' AND user_email = %s ) )", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
					$user_id,
					strtolower( $email )
				)
			);
			return rest_ensure_response( array( 'product_ids' => array_map( 'intval', (array) $ids ) ) );
		} catch ( \Throwable $e ) {
			self::log( 'Status failed: ' . $e->getMessage() );
			return rest_ensure_response( array( 'product_ids' => array() ) );
		}
	}

	private static function reply( string $status, int $http, string $detail = '' ) {
		$body = array( 'status' => $status );
		if ( '' !== $detail ) $body['detail'] = $detail;
		return new WP_REST_Response( $body, $http );
	}

	private static function log( string $message ): void {
		try {
			if ( function_exists( 'wc_get_logger' ) ) wc_get_logger()->warning( $message, array( 'source' => self::LOG_SOURCE ) );
		} catch ( \Throwable $e ) {
			// Logging only.
		}
	}
}

Voltera_Waitlist::boot();
