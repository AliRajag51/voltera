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
 *
 * 3. Store credit (Advanced Coupons) can only be used when the products in
 *    the cart come to $100 or more. Below that the credit is not applied, and
 *    checkout tells the customer how much more to add.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Storefront_Fixes {

	private const AGE_POPUP = 393;

	/** Products subtotal, before coupons, shipping and tax, needed to use store credit. */
	private const CREDIT_MIN_SUBTOTAL = 100;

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
		// Store credit only on a products subtotal of $100 or more.
		add_filter( 'acfw_is_valid_store_credits_redeem_amount', array( self::class, 'credit_minimum' ), 10, 3 );
		add_action( 'woocommerce_after_calculate_totals', array( self::class, 'drop_credit_below_minimum' ), 999 );
		add_action( 'woocommerce_review_order_before_payment', array( self::class, 'credit_minimum_notice' ) );
		// After Advanced Coupons (10) rebuilds the balance line on each checkout refresh.
		add_filter( 'woocommerce_update_order_review_fragments', array( self::class, 'credit_minimum_in_box' ), 20 );
	}

	/**
	 * Puts the minimum message inside the store credit box, under its balance
	 * line. WooCommerce's own error notice is wiped by the next checkout refresh
	 * a moment later; this line is rebuilt on every refresh, so it stays.
	 */
	public static function credit_minimum_in_box( $fragments ) {
		try {
			$selector = '.acfw-store-credit-user-balance';
			if ( ! is_array( $fragments ) || empty( $fragments[ $selector ] ) || ! is_user_logged_in() ) return $fragments;
			$subtotal = self::products_subtotal();
			if ( $subtotal <= 0 || $subtotal >= self::CREDIT_MIN_SUBTOTAL ) return $fragments;
			$note = sprintf(
				'<span class="voltera-credit-minimum-inline" style="display:block;margin-top:8px;padding:9px 11px;border:1px solid #D8B46A;border-radius:10px;background:#FFF6E3;color:#5b4718;font-size:13px;line-height:1.45">Store credit can be used on orders of %1$s or more in products. Add <strong>%2$s</strong> more to use it.</span>',
				esc_html( self::money( self::CREDIT_MIN_SUBTOTAL ) ),
				esc_html( self::money( self::CREDIT_MIN_SUBTOTAL - $subtotal ) )
			);
			$html = (string) $fragments[ $selector ];
			$at   = strrpos( $html, '</p>' );
			$fragments[ $selector ] = false === $at ? $html . $note : substr_replace( $html, $note . '</p>', $at, 4 );
		} catch ( \Throwable $error ) {
			// The box shows as before.
		}
		return $fragments;
	}

	/**
	 * What the customer pays for products: kit and bundle prices count, free
	 * lines (BOGO matches, Bac Water gifts) count as $0, before coupons,
	 * shipping and tax. WooCommerce's own subtotal lists BOGO matches at full
	 * price and takes them off later, so it is not used here.
	 */
	private static function products_subtotal(): float {
		if ( ! function_exists( 'WC' ) || ! WC()->cart ) return 0.0;
		$with_tax = wc_prices_include_tax();
		$subtotal = 0.0;
		foreach ( WC()->cart->get_cart() as $item ) {
			if ( ! empty( $item['wdr_free_product'] ) || ! empty( $item['vko_gift'] ) || ! empty( $item['vtgr_gift'] ) || ! empty( $item['vlo_gift'] ) ) continue;
			if ( isset( $item['line_subtotal'] ) ) {
				$subtotal += (float) $item['line_subtotal'] + ( $with_tax ? (float) ( $item['line_subtotal_tax'] ?? 0 ) : 0 );
			} elseif ( isset( $item['data'] ) && $item['data'] instanceof WC_Product ) {
				$subtotal += (float) $item['data']->get_price() * (int) ( $item['quantity'] ?? 0 );
			}
		}
		return round( $subtotal, 2 );
	}

	private static function money( float $amount ): string {
		return '$' . number_format( $amount, 2 );
	}

	/** Refuses to apply store credit, by hand or automatically, below the minimum. */
	public static function credit_minimum( $is_valid, $amount = 0, $cart_total = 0 ) {
		if ( true !== $is_valid ) return $is_valid;
		$subtotal = self::products_subtotal();
		if ( $subtotal >= self::CREDIT_MIN_SUBTOTAL ) return $is_valid;
		return new WP_Error(
			'voltera_store_credit_minimum',
			sprintf(
				'Store credit can be used on orders of %1$s or more in products. Add %2$s more to use it.',
				self::money( self::CREDIT_MIN_SUBTOTAL ),
				self::money( self::CREDIT_MIN_SUBTOTAL - $subtotal )
			),
			array( 'status' => 400 )
		);
	}

	/** Takes applied store credit off again when the cart drops below the minimum. */
	public static function drop_credit_below_minimum( $cart ): void {
		static $running = false;
		if ( $running || ! $cart instanceof WC_Cart || ! function_exists( 'ACFWF' ) ) return;
		try {
			$checkout = ACFWF()->Store_Credits_Checkout;
			$code     = $checkout->get_store_credit_coupon_code();
			if ( ! $code || ! $cart->has_discount( $code ) || self::products_subtotal() >= self::CREDIT_MIN_SUBTOTAL ) return;
			$running = true;
			$cart->remove_coupon( $code );
			$checkout->clear_store_credit_session();
			// Not a choice the customer made: auto-apply may add it back once the cart reaches the minimum.
			if ( WC()->session ) WC()->session->set( 'acfw_store_credits_manually_removed', null );
			$cart->calculate_totals();
		} catch ( \Throwable $error ) {
			// Checkout carries on; the credit stays as it was.
		} finally {
			$running = false;
		}
	}

	/** At checkout, a customer with credit and a cart below the minimum is told how much to add. */
	public static function credit_minimum_notice(): void {
		try {
			if ( ! is_user_logged_in() || ! function_exists( 'ACFWF' ) ) return;
			$subtotal = self::products_subtotal();
			if ( $subtotal <= 0 || $subtotal >= self::CREDIT_MIN_SUBTOTAL ) return;
			$balance = (float) ACFWF()->Store_Credits_Calculate->get_customer_balance( get_current_user_id() );
			if ( $balance <= 0 ) return;
			printf(
				'<div class="voltera-credit-minimum" style="margin:0 0 16px;padding:12px 14px;border:1px solid #D8B46A;border-radius:12px;background:#FFF6E3;color:#5b4718;font-size:14px;line-height:1.45">You have <strong>%1$s</strong> in store credit. It can be used on orders of %2$s or more in products. Add <strong>%3$s</strong> more to your cart to use it.</div>',
				esc_html( self::money( $balance ) ),
				esc_html( self::money( self::CREDIT_MIN_SUBTOTAL ) ),
				esc_html( self::money( self::CREDIT_MIN_SUBTOTAL - $subtotal ) )
			);
		} catch ( \Throwable $error ) {
			// No note; checkout is unaffected.
		}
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
