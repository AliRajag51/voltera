<?php
/**
 * GA4 orders from the server (Measurement Protocol).
 *
 * GA4 hears about a sale only when the shopper's browser loads the thank-you
 * page and the tag runs there. Venmo, Zelle and Cash App buyers often leave at
 * once to open their payment app, and ad blockers stop the tag, so those sales
 * never reach GA4 (about 1 order in 6 in December 2026).
 *
 * This sends the same "purchase" from WordPress when an order is placed, with
 * the shopper's own GA4 visitor and session IDs (read from the _ga cookies at
 * checkout), so GA4 credits it to the same visit, ad or email. GA4 drops a
 * purchase whose transaction ID it already has, so orders the browser did send
 * are not counted twice.
 *
 * It never changes an order's totals or status and never stops an order: every
 * step is wrapped, and a failure is only logged (WooCommerce > Status > Logs,
 * source "voltera-ga4-orders"). Sending happens in the background (Action
 * Scheduler), never during checkout.
 *
 * Switches (WooCommerce > GA4 orders): mode "off" or "live", and the API secret.
 * Emergency off, without the admin: define( 'VOLTERA_GA4_ORDERS', false );
 * in wp-config.php. Rollback: switch off, or delete this file and its
 * require_once line in voltera-commerce.php. The saved order fields are inert.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_GA4_Orders {

	const MEASUREMENT_ID = 'G-R10Y5TN409';
	const COOKIE_SESSION = '_ga_R10Y5TN409';
	const OPTION_MODE    = 'voltera_ga4_orders_mode';
	const OPTION_SECRET  = 'voltera_ga4_orders_secret';
	const META_IDS       = '_voltera_ga4_ids';
	const META_SENT      = '_voltera_ga4_sent';
	const HOOK           = 'voltera_ga4_send_order';
	const GROUP          = 'voltera-ga4-orders';
	const LOG_SOURCE     = 'voltera-ga4-orders';
	const PAID           = array( 'processing', 'on-hold', 'completed' );
	const MAX_AGE        = 70 * HOUR_IN_SECONDS; // GA4 accepts events up to 72 hours old.

	public static function boot(): void {
		add_action( 'woocommerce_checkout_order_processed', array( self::class, 'on_classic_checkout' ), 98, 3 );
		add_action( 'woocommerce_store_api_checkout_order_processed', array( self::class, 'remember_ids' ), 98, 1 );
		add_action( 'woocommerce_order_status_changed', array( self::class, 'on_status' ), 20, 4 );
		add_action( self::HOOK, array( self::class, 'send' ), 10, 1 );
		add_action( 'admin_menu', array( self::class, 'menu' ), 62 );
		add_action( 'admin_post_' . self::OPTION_MODE, array( self::class, 'save' ) );
	}

	public static function mode(): string {
		if ( defined( 'VOLTERA_GA4_ORDERS' ) && ! VOLTERA_GA4_ORDERS ) return 'off';
		return 'live' === get_option( self::OPTION_MODE, 'off' ) ? 'live' : 'off';
	}

	private static function secret(): string {
		return trim( (string) get_option( self::OPTION_SECRET, '' ) );
	}

	/* --------------------------------------------------------- at checkout */

	public static function on_classic_checkout( $order_id, $posted_data = array(), $order = null ): void {
		self::remember_ids( $order instanceof WC_Order ? $order : $order_id );
	}

	/** Save the shopper's GA4 visitor and session IDs on the order. Never throws. */
	public static function remember_ids( $order ): void {
		try {
			$order = $order instanceof WC_Order ? $order : wc_get_order( $order );
			if ( ! $order instanceof WC_Order || '' !== (string) $order->get_meta( self::META_IDS ) ) return;
			$ids = self::cookie_ids();
			if ( ! $ids ) return;
			$order->update_meta_data( self::META_IDS, wp_json_encode( $ids ) );
			$order->save_meta_data();
		} catch ( \Throwable $e ) {
			self::log( 'IDs not saved: ' . $e->getMessage() );
		}
	}

	/** {cid, sid?, sn?} from the _ga cookies, or null. */
	public static function cookie_ids(): ?array {
		$ga = isset( $_COOKIE['_ga'] ) && is_string( $_COOKIE['_ga'] ) ? (string) $_COOKIE['_ga'] : ''; // phpcs:ignore -- checked below.
		// GA1.1.123456789.1700000000 -> 123456789.1700000000
		if ( ! preg_match( '/^GA\d\.\d+\.(\d{1,20}\.\d{1,12})$/', $ga, $m ) ) return null;
		$ids = array( 'cid' => $m[1] );

		$s = isset( $_COOKIE[ self::COOKIE_SESSION ] ) && is_string( $_COOKIE[ self::COOKIE_SESSION ] ) ? (string) $_COOKIE[ self::COOKIE_SESSION ] : ''; // phpcs:ignore
		if ( preg_match( '/^GS1\.\d+\.(\d{6,12})\.(\d{1,6})\./', $s, $m ) ) {
			// GS1.1.<session id>.<session number>.<...>
			$ids['sid'] = $m[1];
			$ids['sn']  = $m[2];
		} elseif ( preg_match( '/^GS2\.\d+\.s(\d{6,12})(?:\$o(\d{1,6}))?/', $s, $m ) ) {
			// GS2.1.s<session id>$o<session number>$g...
			$ids['sid'] = $m[1];
			if ( ! empty( $m[2] ) ) $ids['sn'] = $m[2];
		}
		return $ids;
	}

	/* --------------------------------------------------------- on payment */

	public static function on_status( $order_id, $from, $to, $order = null ): void {
		try {
			if ( 'live' !== self::mode() || '' === self::secret() || ! in_array( $to, self::PAID, true ) ) return;
			$order = $order instanceof WC_Order ? $order : wc_get_order( $order_id );
			if ( ! self::eligible( $order ) ) return;
			if ( function_exists( 'as_has_scheduled_action' ) && as_has_scheduled_action( self::HOOK, array( (int) $order->get_id() ), self::GROUP ) ) return;
			// A minute later, in the background: checkout is never slowed down.
			as_schedule_single_action( time() + MINUTE_IN_SECONDS, self::HOOK, array( (int) $order->get_id() ), self::GROUP );
		} catch ( \Throwable $e ) {
			self::log( 'Order ' . $order_id . ' not queued: ' . $e->getMessage() );
		}
	}

	/** A customer order placed through the checkout, not yet sent. */
	private static function eligible( $order ): bool {
		if ( ! $order instanceof WC_Order || $order instanceof WC_Order_Refund ) return false;
		if ( '' !== (string) $order->get_meta( self::META_SENT ) ) return false;
		if ( ! in_array( $order->get_created_via(), array( 'checkout', 'store-api' ), true ) ) return false;
		return (float) $order->get_total() > 0;
	}

	/** Build and send the purchase. Called by Action Scheduler. */
	public static function send( $order_id ): void {
		try {
			$order = wc_get_order( (int) $order_id );
			if ( 'live' !== self::mode() || '' === self::secret() || ! self::eligible( $order ) ) return;
			if ( ! in_array( $order->get_status(), self::PAID, true ) ) return;

			$created = $order->get_date_created();
			$when    = $created ? $created->getTimestamp() : time();
			if ( time() - $when > self::MAX_AGE ) {
				self::mark( $order, 'too old' );
				return;
			}

			$response = wp_remote_post(
				self::endpoint( false ),
				array(
					'timeout' => 10,
					'headers' => array( 'Content-Type' => 'application/json' ),
					'body'    => wp_json_encode( self::payload( $order, $when ) ),
				)
			);
			$code = is_wp_error( $response ) ? 0 : (int) wp_remote_retrieve_response_code( $response );
			if ( $code < 200 || $code >= 300 ) {
				self::log( 'Order ' . $order->get_id() . ' not sent: ' . ( is_wp_error( $response ) ? $response->get_error_message() : 'HTTP ' . $code ) );
				return; // Not marked, so a later status change can try again.
			}
			self::mark( $order, gmdate( 'c' ) );
		} catch ( \Throwable $e ) {
			self::log( 'Order ' . $order_id . ' not sent: ' . $e->getMessage() );
		}
	}

	public static function endpoint( bool $debug ): string {
		return 'https://www.google-analytics.com/' . ( $debug ? 'debug/' : '' ) . 'mp/collect?measurement_id='
			. rawurlencode( self::MEASUREMENT_ID ) . '&api_secret=' . rawurlencode( self::secret() );
	}

	/** The GA4 request body for one order. Public for the debug check. */
	public static function payload( WC_Order $order, int $when ): array {
		$ids = json_decode( (string) $order->get_meta( self::META_IDS ), true );
		$ids = is_array( $ids ) ? $ids : array();
		// No GA cookie (blocked tag): a stable stand-in ID, so the sale still counts.
		$cid = ! empty( $ids['cid'] ) ? (string) $ids['cid'] : ( (string) abs( crc32( 'voltera-order-' . $order->get_id() ) ) . '.' . $when );

		$items = array();
		foreach ( $order->get_items() as $item ) {
			if ( ! $item instanceof WC_Order_Item_Product ) continue;
			$qty     = max( 1, (int) $item->get_quantity() );
			$product = $item->get_product();
			$row     = array(
				'item_id'   => (string) ( $item->get_variation_id() ?: $item->get_product_id() ),
				'item_name' => wp_strip_all_tags( $item->get_name() ),
				'price'     => round( (float) $item->get_total() / $qty, 2 ),
				'quantity'  => $qty,
			);
			if ( $product && $product->is_type( 'variation' ) ) {
				$row['item_variant'] = wp_strip_all_tags( wc_get_formatted_variation( $product, true, false, false ) );
			}
			$items[] = $row;
		}

		$params = array(
			'transaction_id'       => (string) $order->get_order_number(),
			'value'                => round( (float) $order->get_total(), 2 ),
			'currency'             => $order->get_currency(),
			'tax'                  => round( (float) $order->get_total_tax(), 2 ),
			'shipping'             => round( (float) $order->get_shipping_total(), 2 ),
			'payment_type'         => wp_strip_all_tags( $order->get_payment_method_title() ),
			'items'                => $items,
			'engagement_time_msec' => 1,
		);
		$coupons = $order->get_coupon_codes();
		if ( $coupons ) $params['coupon'] = implode( ',', $coupons );
		if ( ! empty( $ids['sid'] ) ) $params['session_id'] = (string) $ids['sid'];
		if ( ! empty( $ids['sn'] ) ) $params['session_number'] = (int) $ids['sn'];

		return array(
			'client_id'       => $cid,
			'timestamp_micros' => $when * 1000000,
			'events'          => array( array( 'name' => 'purchase', 'params' => $params ) ),
		);
	}

	private static function mark( WC_Order $order, string $value ): void {
		$order->update_meta_data( self::META_SENT, $value );
		$order->save_meta_data();
	}

	private static function log( string $message ): void {
		try {
			if ( function_exists( 'wc_get_logger' ) ) wc_get_logger()->warning( $message, array( 'source' => self::LOG_SOURCE ) );
		} catch ( \Throwable $e ) {
			// Logging only.
		}
	}

	/* ------------------------------------------------------------- admin */

	public static function menu(): void {
		add_submenu_page( 'woocommerce', 'GA4 orders', 'GA4 orders', 'manage_woocommerce', 'voltera-ga4-orders', array( self::class, 'page' ) );
	}

	public static function page(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) return;
		$mode   = self::mode();
		$locked = defined( 'VOLTERA_GA4_ORDERS' ) && ! VOLTERA_GA4_ORDERS;
		echo '<div class="wrap"><h1>GA4 orders</h1>';
		echo '<p>Sends each paid order to Google Analytics (' . esc_html( self::MEASUREMENT_ID ) . ') from the server, so sales are counted even when the shopper\'s browser never loads the thank-you page.</p>';
		if ( $locked ) echo '<p><strong>Turned off in wp-config.php (VOLTERA_GA4_ORDERS).</strong></p>';
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::OPTION_MODE ) . '">';
		wp_nonce_field( self::OPTION_MODE );
		echo '<p><select name="mode"' . disabled( $locked, true, false ) . '>';
		foreach ( array( 'off' => 'Off', 'live' => 'Live: send paid orders' ) as $value => $label ) {
			echo '<option value="' . esc_attr( $value ) . '"' . selected( $mode, $value, false ) . '>' . esc_html( $label ) . '</option>';
		}
		echo '</select></p><p><label>Measurement Protocol API secret<br><input type="password" name="secret" autocomplete="off" placeholder="' . ( '' !== self::secret() ? esc_attr__( 'Saved (leave empty to keep)' ) : '' ) . '" style="width:320px"></label></p>';
		submit_button( 'Save', 'primary', 'submit', false );
		echo '</form></div>';
	}

	public static function save(): void {
		if ( ! current_user_can( 'manage_woocommerce' ) ) wp_die( 'Not allowed.' );
		check_admin_referer( self::OPTION_MODE );
		$mode = isset( $_POST['mode'] ) ? sanitize_key( wp_unslash( $_POST['mode'] ) ) : 'off';
		update_option( self::OPTION_MODE, 'live' === $mode ? 'live' : 'off', false );
		$secret = isset( $_POST['secret'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['secret'] ) ) ) : '';
		if ( '' !== $secret ) update_option( self::OPTION_SECRET, $secret, false );
		wp_safe_redirect( admin_url( 'admin.php?page=voltera-ga4-orders' ) );
		exit;
	}
}

Voltera_GA4_Orders::boot();
