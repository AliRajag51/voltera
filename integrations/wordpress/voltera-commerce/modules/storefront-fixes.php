<?php
/**
 * Two small fixes for the headless storefront.
 *
 * 1. Coupons that check who the shopper is (VOLTERA15 is for a first order).
 *    The storefront's cart carries a WooCommerce Cart-Token, not a login
 *    cookie, so WordPress sees nobody signed in and refuses them. While a
 *    coupon is checked, the account that owns the cart is used instead. The
 *    coupon's own rules are not changed.
 *
 * 2. The old theme's 21+ popup (Elementor template 393) is not shown: the
 *    storefront has its own gate.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Storefront_Fixes {

	private const AGE_POPUP = 393;

	private static bool $borrowed = false;

	public static function boot(): void {
		// The coupon rules run at 10.
		add_filter( 'woocommerce_coupon_is_valid', array( self::class, 'use_cart_owner' ), 9 );
		add_filter( 'woocommerce_coupon_is_valid', array( self::class, 'give_back' ), 11 );
		add_action( 'elementor/theme/before_do_popup', array( self::class, 'skip_age_popup' ) );
		// Before WooCommerce sends a customer from wp-admin to My Account.
		add_action( 'admin_init', array( self::class, 'admin_sign_in' ), 1 );
		// The storefront's My Account shows the customer's store credit.
		add_filter( 'rest_post_dispatch', array( self::class, 'add_store_credit' ), 10, 3 );
	}

	/**
	 * Adds `store_credit` (Advanced Coupons balance, in dollars) to the account
	 * the bridge's /me route returns. That route has already checked who the
	 * customer is; nothing else is read or changed.
	 */
	public static function add_store_credit( $response, $server, $request ) {
		try {
			if ( ! $request instanceof WP_REST_Request || '/nvm/v1/me' !== $request->get_route() ) return $response;
			if ( ! $response instanceof WP_REST_Response || 200 !== $response->get_status() ) return $response;
			$data = $response->get_data();
			$id   = is_array( $data ) ? (int) ( $data['user']['id'] ?? 0 ) : 0;
			if ( ! $id ) return $response;
			global $wpdb;
			$table = $wpdb->prefix . 'acfw_store_credits';
			if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $table ) ) !== $table ) return $response;
			$balance = (float) $wpdb->get_var( $wpdb->prepare(
				"SELECT COALESCE(SUM(CASE WHEN entry_type = 'increase' THEN entry_amount ELSE -entry_amount END), 0) FROM {$table} WHERE user_id = %d", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name only
				$id
			) );
			$data['user']['store_credit'] = round( max( 0, $balance ), 2 );
			$response->set_data( $data );
		} catch ( \Throwable $error ) {
			// The account still loads without the balance.
		}
		return $response;
	}

	/**
	 * Someone signed in as a customer who opens wp-admin gets the sign-in page,
	 * so staff can switch to their own account. WooCommerce would send them to
	 * My Account, which is the storefront, and they could never reach it.
	 */
	public static function admin_sign_in(): void {
		global $pagenow;
		if ( ! is_user_logged_in() || current_user_can( 'edit_posts' ) || wp_doing_ajax() || wp_doing_cron() ) return;
		if ( in_array( $pagenow, array( 'admin-post.php', 'admin-ajax.php', 'async-upload.php' ), true ) ) return;
		wp_safe_redirect( wp_login_url( admin_url(), true ) );
		exit;
	}

	public static function use_cart_owner( $valid ) {
		if ( self::$borrowed || get_current_user_id() || ! function_exists( 'WC' ) || ! WC()->session ) return $valid;
		// Only an account's session is keyed by a user ID, and WooCommerce has verified the token.
		$owner = (string) WC()->session->get_customer_id();
		if ( ctype_digit( $owner ) && (int) $owner > 0 && get_userdata( (int) $owner ) ) {
			self::$borrowed = true;
			wp_set_current_user( (int) $owner );
		}
		return $valid;
	}

	public static function give_back( $valid ) {
		if ( self::$borrowed ) {
			self::$borrowed = false;
			wp_set_current_user( 0 );
		}
		return $valid;
	}

	public static function skip_age_popup( $locations ): void {
		if ( is_object( $locations ) && is_callable( array( $locations, 'skip_doc_in_location' ) ) ) {
			$locations->skip_doc_in_location( 'popup', self::AGE_POPUP );
		}
	}
}

Voltera_Storefront_Fixes::boot();
