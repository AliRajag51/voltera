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
 *
 * 4. Credit campaigns: credit given in a campaign (e.g. $25, Dec 2026) ends
 *    at a set moment. A scheduled job then takes off what is left of the
 *    campaign amount (campaign credit counts as spent first), and from that
 *    moment checkout no longer accepts it. Other credit is not touched.
 *
 * 5. Welcome credit: every new customer account gets $25 store credit, in its
 *    own campaign that ends 14 days after registration (same expiry job as
 *    above). Not given to an email that already has a paid order. Switched
 *    off by setting the option voltera_signup_credit to anything but 'on'.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Storefront_Fixes {

	private const AGE_POPUP = 393;

	/** Products subtotal, before coupons, shipping and tax, needed to use store credit. */
	private const CREDIT_MIN_SUBTOTAL = 100;

	/** Option: campaign key => [ amount, loaded_at, expires_at (Unix, UTC), label ]. */
	public const CAMPAIGNS = 'voltera_credit_campaigns';
	/** User meta: the campaign the customer's credit came from, and active|expired|error. */
	public const CAMPAIGN_META   = '_voltera_credit_campaign';
	public const CAMPAIGN_STATUS = '_voltera_credit_campaign_status';
	/** Action Scheduler hook that ends a campaign; one argument, the campaign key. */
	public const EXPIRE_HOOK = 'voltera_expire_credit_campaign';

	/** Welcome credit for new accounts: option 'on' turns it on; amount and days it lasts. */
	public const SIGNUP_OPTION = 'voltera_signup_credit';
	private const SIGNUP_AMOUNT = 25.0;
	private const SIGNUP_DAYS   = 14;
	/** User meta: when the welcome credit was given (Unix), so it is never given twice. */
	private const SIGNUP_META   = '_voltera_signup_credit';
	/** Campaign keys of welcome credit start with this; one campaign per customer. */
	private const SIGNUP_PREFIX = 'signup-';

	/** Unpaid card orders are cancelled after this long; Zelle, Cash App and Venmo keep WooCommerce's hold time. */
	private const CARD_GATEWAY        = 'maef_child_gateway';
	private const CARD_CANCEL_MINUTES = 60;
	public const CARD_CANCEL_HOOK     = 'voltera_cancel_unpaid_card_orders';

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
		add_action( self::EXPIRE_HOOK, array( self::class, 'expire_campaign' ), 10, 1 );
		// After Advanced Coupons sets a new user's balance to zero (10).
		add_action( 'user_register', array( self::class, 'give_signup_credit' ), 30, 1 );
		// Metorik syncs carts on shutdown at 10; the cart owner is set just around it.
		add_action( 'shutdown', array( self::class, 'metorik_owner_on' ), 9 );
		add_action( 'shutdown', array( self::class, 'metorik_owner_off' ), 11 );
		// Every 5 minutes: cancel card orders left unpaid for an hour, so held store credit goes back.
		add_action( self::CARD_CANCEL_HOOK, array( self::class, 'cancel_unpaid_card_orders' ) );
		add_action( 'action_scheduler_init', array( self::class, 'schedule_card_cancel' ) );
		// The storefront's order list gets a payment link for unpaid orders.
		add_filter( 'rest_post_dispatch', array( self::class, 'add_pay_url' ), 10, 3 );
		// That link works even if the WordPress sign-in from checkout has ended.
		add_filter( 'map_meta_cap', array( self::class, 'pay_with_order_key' ), 10, 4 );
	}

	/**
	 * Add pay_url to unpaid orders (pending or failed) in /nvm/v1/me/orders: the
	 * order's own WooCommerce payment page, so the customer can finish that same
	 * order with its store credit still applied.
	 */
	public static function add_pay_url( $response, $server, $request ) {
		try {
			if ( ! $request instanceof WP_REST_Request || '/nvm/v1/me/orders' !== $request->get_route() ) return $response;
			if ( ! $response instanceof WP_REST_Response || 200 !== $response->get_status() ) return $response;
			$data = $response->get_data();
			if ( ! is_array( $data ) || empty( $data['orders'] ) || ! is_array( $data['orders'] ) ) return $response;
			foreach ( $data['orders'] as $i => $row ) {
				$order = wc_get_order( (int) ( $row['id'] ?? 0 ) );
				$data['orders'][ $i ]['pay_url'] = ( $order instanceof WC_Order && $order->needs_payment() && $order->has_status( array( 'pending', 'failed' ) ) )
					? $order->get_checkout_payment_url()
					: null;
			}
			$response->set_data( $data );
		} catch ( \Throwable $error ) {
			// The order list still loads without the links.
		}
		return $response;
	}

	/**
	 * On the order-pay page, the order's secret key lets its customer pay an
	 * unpaid order without signing in to WordPress again, as WooCommerce already
	 * allows for guest orders. Paying only; nothing else about the order or account.
	 */
	public static function pay_with_order_key( $caps, $cap, $user_id, $args ) {
		if ( 'pay_for_order' !== $cap || is_admin() || empty( $_GET['key'] ) || empty( $args[0] ) ) return $caps; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$order = wc_get_order( (int) $args[0] );
		if ( ! $order instanceof WC_Order || ! $order->needs_payment() || ! $order->has_status( array( 'pending', 'failed' ) ) ) return $caps;
		$key = sanitize_text_field( wp_unslash( $_GET['key'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		if ( ! hash_equals( $order->get_order_key(), $key ) ) return $caps;
		// Signed in as someone else: leave WooCommerce's own rule in place.
		if ( $user_id && (int) $order->get_customer_id() !== (int) $user_id ) return $caps;
		return array( 'exist' );
	}

	public static function schedule_card_cancel(): void {
		if ( function_exists( 'as_has_scheduled_action' ) && ! as_has_scheduled_action( self::CARD_CANCEL_HOOK ) ) {
			as_schedule_recurring_action( time() + 300, 300, self::CARD_CANCEL_HOOK, array(), 'voltera' );
		}
	}

	/**
	 * Cancel "Pay by Card" orders still pending payment an hour after they were
	 * placed. Only unpaid checkout orders; other payment methods are not touched.
	 * Cancelling makes Advanced Coupons give the order's store credit back.
	 */
	public static function cancel_unpaid_card_orders(): void {
		if ( ! function_exists( 'wc_get_orders' ) ) {
			return;
		}
		$ids = wc_get_orders(
			array(
				'status'         => 'pending',
				'payment_method' => self::CARD_GATEWAY,
				'date_created'   => '<' . ( time() - self::CARD_CANCEL_MINUTES * MINUTE_IN_SECONDS ),
				'limit'          => 50,
				'return'         => 'ids',
			)
		);
		foreach ( $ids as $id ) {
			try {
				$order = wc_get_order( $id );
				if ( ! $order instanceof WC_Order || self::CARD_GATEWAY !== $order->get_payment_method() || ! $order->has_status( 'pending' ) ) {
					continue;
				}
				if ( $order->is_paid() || $order->get_date_paid() ) {
					continue;
				}
				// Same rule as WooCommerce's own unpaid-order cancel.
				if ( ! apply_filters( 'woocommerce_cancel_unpaid_order', in_array( $order->get_created_via(), array( 'checkout', 'store-api' ), true ), $order ) ) {
					continue;
				}
				$order->update_status( 'cancelled', 'Unpaid card order cancelled after 60 minutes.' );
			} catch ( \Throwable $e ) {
				error_log( 'Voltera card cancel ' . $id . ': ' . $e->getMessage() );
			}
		}
	}

	private static bool $metorik_owner = false;

	/**
	 * Metorik Helper only sends a cart when it knows the customer. Storefront
	 * carts come through the Store API with a Cart-Token, so nobody looks signed
	 * in and Metorik skipped them until checkout. For a Store API request whose
	 * cart belongs to an account (WooCommerce has verified the token), that
	 * account is set while Metorik syncs, then cleared again.
	 */
	public static function metorik_owner_on(): void {
		try {
			if ( get_current_user_id() || ! ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || ! class_exists( 'Metorik_Cart_Tracking' ) ) return;
			$uri = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_unslash( $_SERVER['REQUEST_URI'] ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- compared only
			if ( false === strpos( $uri, '/wc/store/' ) || ! function_exists( 'WC' ) || ! WC()->session ) return;
			$owner = (string) WC()->session->get_customer_id();
			if ( ctype_digit( $owner ) && (int) $owner > 0 && get_userdata( (int) $owner ) ) {
				wp_set_current_user( (int) $owner );
				self::$metorik_owner = true;
			}
		} catch ( \Throwable $error ) {
			// Metorik simply skips the cart, as before.
		}
	}

	public static function metorik_owner_off(): void {
		if ( self::$metorik_owner ) {
			self::$metorik_owner = false;
			wp_set_current_user( 0 );
		}
	}

	/** The customer's active credit campaign, or null. */
	private static function campaign_for( int $user_id ): ?array {
		if ( $user_id <= 0 ) return null;
		$key = (string) get_user_meta( $user_id, self::CAMPAIGN_META, true );
		if ( '' === $key || 'active' !== get_user_meta( $user_id, self::CAMPAIGN_STATUS, true ) ) return null;
		$campaigns = get_option( self::CAMPAIGNS, array() );
		return isset( $campaigns[ $key ] ) && is_array( $campaigns[ $key ] ) ? $campaigns[ $key ] + array( 'key' => $key ) : null;
	}

	/** True once the customer's campaign has passed its end, before the job has removed it. */
	private static function campaign_ended_for( int $user_id ): bool {
		$campaign = self::campaign_for( $user_id );
		return null !== $campaign && time() >= (int) $campaign['expires_at'];
	}

	/**
	 * Ends a campaign: for each of its customers, takes off what is left of the
	 * campaign amount, never more than their balance. Campaign credit counts as
	 * spent first; credit returned for a cancelled or refunded order counts as
	 * unspent again. Runs in rounds of 100 until every customer is done.
	 */
	public static function expire_campaign( $key ): void {
		$key       = (string) $key;
		$campaigns = get_option( self::CAMPAIGNS, array() );
		if ( empty( $campaigns[ $key ] ) || ! function_exists( 'ACFWF' ) || ! function_exists( 'as_schedule_single_action' ) ) return;
		$campaign = $campaigns[ $key ];
		if ( time() < (int) $campaign['expires_at'] ) {
			as_schedule_single_action( (int) $campaign['expires_at'], self::EXPIRE_HOOK, array( $key ), 'voltera' );
			return;
		}
		$users = get_users( array(
			'fields'     => 'ID',
			'number'     => 100,
			'meta_query' => array( // phpcs:ignore WordPress.DB.SlowDBQuery -- runs once per campaign, in rounds
				array( 'key' => self::CAMPAIGN_META, 'value' => $key ),
				array( 'key' => self::CAMPAIGN_STATUS, 'value' => 'active' ),
			),
		) );
		global $wpdb;
		$table  = $wpdb->prefix . 'acfw_store_credits';
		$since  = gmdate( 'Y-m-d H:i:s', (int) $campaign['loaded_at'] );
		$amount = (float) $campaign['amount'];
		foreach ( $users as $user_id ) {
			$user_id = (int) $user_id;
			try {
				$balance = (float) ACFWF()->Store_Credits_Calculate->get_customer_balance( $user_id );
				$spent   = (float) $wpdb->get_var( $wpdb->prepare(
					"SELECT COALESCE(SUM(CASE WHEN entry_type = 'decrease' THEN entry_amount WHEN entry_action IN ('cancelled_order','refund') THEN -entry_amount ELSE 0 END), 0) FROM {$table} WHERE user_id = %d AND entry_date >= %s", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name only
					$user_id,
					$since
				) );
				$remove = round( min( max( 0, $amount - max( 0, $spent ) ), $balance ), 2 );
				if ( $remove > 0 ) {
					$entry = new \ACFWF\Models\Objects\Store_Credit_Entry();
					$entry->set_prop( 'user_id', $user_id );
					$entry->set_prop( 'type', 'decrease' );
					$entry->set_prop( 'action', 'admin_decrease' );
					$entry->set_prop( 'amount', $remove );
					$entry->set_prop( 'note', $campaign['label'] . ' expired' );
					if ( is_wp_error( $entry->save( true ) ) ) {
						update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'error' );
						continue;
					}
				}
				update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'expired' );
			} catch ( \Throwable $error ) {
				update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'error' );
			}
		}
		if ( 100 === count( $users ) ) {
			as_schedule_single_action( time() + 30, self::EXPIRE_HOOK, array( $key ), 'voltera' );
		} elseif ( 0 === strpos( $key, self::SIGNUP_PREFIX ) ) {
			// A customer's own welcome campaign is finished: drop it so the option stays small.
			$campaigns = get_option( self::CAMPAIGNS, array() );
			unset( $campaigns[ $key ] );
			update_option( self::CAMPAIGNS, $campaigns, false );
		}
	}

	/**
	 * Gives a new customer account the welcome credit, in its own campaign that
	 * ends SIGNUP_DAYS after registration. Only customer accounts, only once,
	 * and not when the email already has a paid order. Registration never
	 * fails because of this: any problem just means no credit.
	 */
	public static function give_signup_credit( $user_id ): void {
		try {
			$user_id = (int) $user_id;
			if ( 'on' !== get_option( self::SIGNUP_OPTION ) || ! function_exists( 'ACFWF' ) || ! function_exists( 'as_schedule_single_action' ) ) return;
			$user = get_userdata( $user_id );
			if ( ! $user || ! in_array( 'customer', (array) $user->roles, true ) || get_user_meta( $user_id, self::SIGNUP_META, true ) ) return;
			if ( function_exists( 'wc_get_orders' ) && is_email( $user->user_email ) && wc_get_orders( array(
				'billing_email' => $user->user_email,
				'status'        => array( 'processing', 'completed' ),
				'limit'         => 1,
				'return'        => 'ids',
			) ) ) return;

			$now     = time();
			$expires = $now + self::SIGNUP_DAYS * DAY_IN_SECONDS;
			$entry   = new \ACFWF\Models\Objects\Store_Credit_Entry();
			$entry->set_prop( 'user_id', $user_id );
			$entry->set_prop( 'type', 'increase' );
			$entry->set_prop( 'action', 'admin_increase' );
			$entry->set_prop( 'object_id', $user_id );
			$entry->set_prop( 'amount', self::SIGNUP_AMOUNT );
			$entry->set_prop( 'note', sprintf( '$%d welcome credit, expires %s CT', (int) self::SIGNUP_AMOUNT, wp_date( 'M j, Y g:i A', $expires ) ) );
			if ( is_wp_error( $entry->save( true ) ) ) return;
			update_user_meta( $user_id, self::SIGNUP_META, $now );

			$key                 = self::SIGNUP_PREFIX . $user_id;
			$campaigns           = get_option( self::CAMPAIGNS, array() );
			$campaigns[ $key ]   = array(
				'amount'     => self::SIGNUP_AMOUNT,
				'loaded_at'  => $now,
				'expires_at' => $expires,
				'label'      => sprintf( '$%d welcome credit', (int) self::SIGNUP_AMOUNT ),
			);
			update_option( self::CAMPAIGNS, $campaigns, false );
			update_user_meta( $user_id, self::CAMPAIGN_META, $key );
			update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'active' );
			as_schedule_single_action( $expires, self::EXPIRE_HOOK, array( $key ), 'voltera' );
		} catch ( \Throwable $error ) {
			error_log( 'Voltera welcome credit ' . $user_id . ': ' . $error->getMessage() );
		}
	}

	/**
	 * Puts the minimum message inside the store credit box, under its balance
	 * line. WooCommerce's own error notice is wiped by the next checkout refresh
	 * a moment later; this line is rebuilt on every refresh, so it stays.
	 */
	public static function credit_minimum_in_box( $fragments ) {
		try {
			$selector = '.acfw-store-credit-user-balance';
			if ( ! is_array( $fragments ) || empty( $fragments[ $selector ] ) || ! is_user_logged_in() || self::campaign_ended_for( get_current_user_id() ) ) return $fragments;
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
		if ( self::campaign_ended_for( get_current_user_id() ) ) {
			return new WP_Error( 'voltera_store_credit_campaign_ended', 'This store credit offer has ended.', array( 'status' => 400 ) );
		}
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
			if ( ! $code || ! $cart->has_discount( $code ) ) return;
			if ( self::products_subtotal() >= self::CREDIT_MIN_SUBTOTAL && ! self::campaign_ended_for( get_current_user_id() ) ) return;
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
			if ( ! is_user_logged_in() || ! function_exists( 'ACFWF' ) || self::campaign_ended_for( get_current_user_id() ) ) return;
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
