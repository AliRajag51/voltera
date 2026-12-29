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
 * 3. Store credit (Advanced Coupons) is one balance made of two kinds:
 *    - promo credit, given by a campaign (4 and 5): only on orders of $100 or
 *      more in products after coupons (store credit and the Zelle, Cash App or
 *      Venmo payment discount are not taken off), and only until the campaign
 *      ends;
 *    - credit we owe the customer, which is everything else (added by staff, a
 *      refund as credit, ...): no minimum and no end date.
 *    An order of $100 or more spends promo credit first; a smaller order only
 *    spends owed credit.
 *
 * 4. Credit campaigns: credit given in a campaign (e.g. $25, Dec 2026) ends
 *    at a set moment. A scheduled job then takes off what is left of it, and
 *    from that moment checkout no longer accepts it. Owed credit is not touched.
 *
 * 5. Welcome credit: every new customer account gets $25 store credit, in its
 *    own campaign that ends 31 days after registration (same expiry job as
 *    above). Not given to an email that already has a paid order. Switched
 *    off by setting the option voltera_signup_credit to anything but 'on'.
 *
 * 6. Staff see and change the two kinds as separate fields (credit-admin.php).
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Storefront_Fixes {

	private const AGE_POPUP = 393;

	/** Products subtotal after coupons (credit_subtotal()), needed to use promo credit. */
	private const CREDIT_MIN_SUBTOTAL = 100;

	/** Option: campaign key => [ amount, loaded_at, expires_at (Unix, UTC), label, adds (ledger entry ID => promo credit staff added) ]. */
	public const CAMPAIGNS = 'voltera_credit_campaigns';
	/** User meta: the campaign the customer's credit came from, and active|expired|error. */
	public const CAMPAIGN_META   = '_voltera_credit_campaign';
	public const CAMPAIGN_STATUS = '_voltera_credit_campaign_status';
	/** Action Scheduler hook that ends a campaign; one argument, the campaign key. */
	public const EXPIRE_HOOK = 'voltera_expire_credit_campaign';

	/** Welcome credit for new accounts: option 'on' turns it on; amount and days it lasts. */
	public const SIGNUP_OPTION = 'voltera_signup_credit';
	private const SIGNUP_AMOUNT = 25.0;
	private const SIGNUP_DAYS   = 31;
	/** User meta: when the welcome credit was given (Unix), so it is never given twice. */
	private const SIGNUP_META   = '_voltera_signup_credit';
	/** Campaign keys of welcome credit start with this; one campaign per customer. */
	private const SIGNUP_PREFIX = 'signup-';

	/** Campaign keys of promo credit given by staff start with this; one per customer. */
	private const STAFF_PREFIX = 'staff-';

	/** User meta: ledger entry ID => promo part, for orders that could not spend promo credit first. */
	private const SPLIT_META = '_voltera_credit_split';
	/** User meta, set when a campaign ends: order ID => promo credit spent on it, so a later cancel does not revive it. */
	private const ENDED_META = '_voltera_credit_ended';
	/** Order meta: products subtotal at checkout, by the same count as the $100 rule. */
	private const ORDER_SUBTOTAL = '_voltera_products_subtotal';

	/** Unpaid card orders are cancelled after this long; Zelle, Cash App and Venmo keep WooCommerce's hold time. */
	private const CARD_GATEWAY        = 'maef_child_gateway';
	private const CARD_CANCEL_MINUTES = 60;
	public const CARD_CANCEL_HOOK     = 'voltera_cancel_unpaid_card_orders';

	private static bool $borrowed = false;

	public static function boot(): void {
		// The public product list (PRISM verification, 2026-12-30): only the
		// storefront's server, signed, or a signed-in user may read it.
		add_filter( 'rest_pre_dispatch', array( self::class, 'close_product_list' ), 5, 3 );
		// The coupon rules run at 10.
		add_filter( 'woocommerce_coupon_is_valid', array( self::class, 'use_cart_owner' ), 9 );
		add_filter( 'woocommerce_coupon_is_valid', array( self::class, 'give_back' ), 11 );
		add_action( 'elementor/theme/before_do_popup', array( self::class, 'skip_age_popup' ) );
		// Before WooCommerce sends a customer from wp-admin to My Account.
		add_action( 'admin_init', array( self::class, 'admin_sign_in' ), 1 );
		// The storefront's My Account shows the customer's store credit.
		add_filter( 'rest_post_dispatch', array( self::class, 'add_store_credit' ), 10, 3 );
		// Promo credit only on a products subtotal of $100 or more; owed credit always.
		add_filter( 'acfw_is_valid_store_credits_redeem_amount', array( self::class, 'credit_minimum' ), 10, 3 );
		add_filter( 'acfw_store_credits_redeem_amount', array( self::class, 'cap_redeem_amount' ), 20, 1 );
		add_action( 'woocommerce_checkout_create_order', array( self::class, 'save_products_subtotal' ), 20, 1 );
		add_action( 'acfw_create_store_credit_entry', array( self::class, 'on_ledger_entry' ), 10, 1 );
		// Before Advanced Coupons applies credit on the payment page of an unpaid order (10).
		add_action( 'wp_ajax_acfwp_apply_store_credits_order_pay', array( self::class, 'cap_order_pay' ), 1 );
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
	 * The customer's promo credit, read from the credit ledger: what is left, and
	 * how much of it each order holds. Null without an active campaign.
	 *
	 * Orders spend promo credit first, except where on_ledger_entry() recorded
	 * otherwise. Credit back from a cancelled order, or a refund of the credit
	 * used on it, goes back to the kind it came from. Money refunded as store
	 * credit is owed, not promo.
	 *
	 * @return array{left: float, held: array<int, float>}|null
	 */
	private static function promo_for( int $user_id, int $skip_entry = 0 ): ?array {
		$campaign = self::campaign_for( $user_id );
		if ( null === $campaign ) return null;
		global $wpdb;
		$rows  = $wpdb->get_results( $wpdb->prepare(
			"SELECT entry_id, entry_type, entry_action, entry_amount, object_id FROM {$wpdb->prefix}acfw_store_credits WHERE user_id = %d AND entry_date >= %s ORDER BY entry_id", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name only
			$user_id,
			gmdate( 'Y-m-d H:i:s', (int) $campaign['loaded_at'] )
		) );
		$split = get_user_meta( $user_id, self::SPLIT_META, true );
		$split = is_array( $split ) ? $split : array();
		$left  = (float) $campaign['amount'];
		$held  = array();
		foreach ( (array) $rows as $row ) {
			$id     = (int) $row->entry_id;
			$amount = (float) $row->entry_amount;
			$order  = (int) $row->object_id;
			if ( $id === $skip_entry ) continue;
			if ( 'decrease' === $row->entry_type ) {
				if ( 'revoked_cashback' === $row->entry_action ) continue;
				$promo = min( $left, $amount, isset( $split[ $id ] ) ? (float) $split[ $id ] : $amount );
				$left -= $promo;
				if ( 'discount' === $row->entry_action ) $held[ $order ] = ( $held[ $order ] ?? 0 ) + $promo;
			} elseif ( isset( $campaign['adds'][ $id ] ) ) {
				$left += min( $amount, (float) $campaign['adds'][ $id ] );
			} elseif ( ! empty( $held[ $order ] ) && ( 'cancelled_order' === $row->entry_action || ( 'refund' === $row->entry_action && self::returns_used_credit( $order, $id ) ) ) ) {
				$promo           = min( $held[ $order ], $amount );
				$left           += $promo;
				$held[ $order ] -= $promo;
			}
		}
		return array( 'left' => round( $left, 2 ), 'held' => $held );
	}

	/** True when a refund entry gives back the store credit used on an order, not money the customer paid. */
	private static function returns_used_credit( int $order_id, int $entry_id ): bool {
		$order = wc_get_order( $order_id );
		if ( ! $order instanceof WC_Order ) return false;
		foreach ( $order->get_meta( 'acfw_refund_store_credit_discount_entry_id', false ) as $meta ) {
			if ( (int) $meta->value === $entry_id ) return true;
		}
		return false;
	}

	/**
	 * The balance as its two kinds.
	 *
	 * @return array{promo: float, owed: float}
	 */
	private static function credit_kinds( int $user_id ): array {
		$balance = max( 0, (float) ACFWF()->Store_Credits_Calculate->get_customer_balance( $user_id ) );
		$promo   = self::promo_for( $user_id );
		$promo   = null === $promo ? 0.0 : min( $promo['left'], $balance );
		return array( 'promo' => round( $promo, 2 ), 'owed' => round( $balance - $promo, 2 ) );
	}

	/** What the customer may spend on an order with this products subtotal. */
	private static function usable_credit( int $user_id, float $subtotal ): float {
		$kinds = self::credit_kinds( $user_id );
		$promo = $subtotal >= self::CREDIT_MIN_SUBTOTAL && ! self::campaign_ended_for( $user_id ) ? $kinds['promo'] : 0.0;
		return round( $kinds['owed'] + $promo, 2 );
	}

	/** Whose cart this is: the signed-in customer, or the account behind a storefront cart. */
	private static function cart_user(): int {
		$user_id = get_current_user_id();
		if ( $user_id || ! function_exists( 'WC' ) || ! WC()->session ) return $user_id;
		$owner = (string) WC()->session->get_customer_id();
		return ctype_digit( $owner ) && get_userdata( (int) $owner ) ? (int) $owner : 0;
	}

	/** Keeps the products subtotal on the order; free lines cannot be told apart there later. */
	public static function save_products_subtotal( $order ): void {
		if ( $order instanceof WC_Order ) $order->update_meta_data( self::ORDER_SUBTOTAL, (string) self::credit_subtotal() );
	}

	private static function order_products_subtotal( WC_Order $order ): float {
		$saved = $order->get_meta( self::ORDER_SUBTOTAL, true );
		return is_numeric( $saved ) ? (float) $saved : (float) $order->get_subtotal();
	}

	/**
	 * After each new ledger entry. Credit spent on an order that may not use
	 * promo credit is recorded as owed credit. Credit that comes back from a
	 * cancelled order after the campaign ended is taken off again, as far as it
	 * was promo.
	 */
	public static function on_ledger_entry( $entry ): void {
		try {
			$user_id  = (int) ( $entry['user_id'] ?? 0 );
			$order_id = (int) ( $entry['object_id'] ?? 0 );
			$amount   = (float) ( $entry['amount'] ?? 0 );
			if ( ! $user_id || ! $order_id ) return;

			if ( 'discount' === $entry['action'] ) {
				$promo = self::promo_for( $user_id, (int) $entry['id'] );
				$order = wc_get_order( $order_id );
				if ( null === $promo || ! $order instanceof WC_Order ) return;
				if ( self::order_products_subtotal( $order ) >= self::CREDIT_MIN_SUBTOTAL && ! self::campaign_ended_for( $user_id ) ) return;
				global $wpdb;
				$before = (float) $wpdb->get_var( $wpdb->prepare(
					"SELECT COALESCE(SUM(CASE WHEN entry_type = 'increase' THEN entry_amount ELSE -entry_amount END), 0) FROM {$wpdb->prefix}acfw_store_credits WHERE user_id = %d AND entry_id <> %d", // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- table name only
					$user_id,
					(int) $entry['id']
				) );
				self::set_promo_part( $user_id, (int) $entry['id'], round( max( 0, $amount - max( 0, $before - $promo['left'] ) ), 2 ) );
			} elseif ( 'cancelled_order' === $entry['action'] ) {
				$ended = get_user_meta( $user_id, self::ENDED_META, true );
				if ( ! is_array( $ended ) || empty( $ended['held'][ $order_id ] ) ) return;
				$remove = round( min( (float) $ended['held'][ $order_id ], $amount ), 2 );
				if ( $remove <= 0 ) return;
				$taken = self::take_off( $user_id, $remove, $ended['label'] . ' expired' );
				if ( is_wp_error( $taken ) ) return;
				// Newer promo credit the customer may have by now is not what ended.
				self::set_promo_part( $user_id, (int) $taken, 0 );
				$ended['held'][ $order_id ] -= $remove;
				update_user_meta( $user_id, self::ENDED_META, $ended );
			}
		} catch ( \Throwable $error ) {
			error_log( 'Voltera credit entry: ' . $error->getMessage() );
		}
	}

	/** Records how much of a ledger entry that takes credit off was promo. */
	private static function set_promo_part( int $user_id, int $entry_id, float $promo ): void {
		$split              = get_user_meta( $user_id, self::SPLIT_META, true );
		$split              = is_array( $split ) ? $split : array();
		$split[ $entry_id ] = $promo;
		update_user_meta( $user_id, self::SPLIT_META, $split );
	}

	/**
	 * For staff: a customer's two kinds of credit.
	 *
	 * @return array{promo: float, owed: float, expires: int|null}
	 */
	public static function credit_fields( int $user_id ): array {
		$campaign = self::campaign_for( $user_id );
		return self::credit_kinds( $user_id ) + array( 'expires' => null === $campaign ? null : (int) $campaign['expires_at'] );
	}

	/**
	 * For staff: adds credit of one kind. All promo credit a customer has shares
	 * one end date, so adding promo credit sets that date for the rest as well.
	 *
	 * @param string $kind    'promo' or 'owed'.
	 * @param int    $expires Unix time promo credit ends; not used for owed credit.
	 * @return \ACFWF\Models\Objects\Store_Credit_Entry|WP_Error The ledger entry.
	 */
	public static function add_credit( int $user_id, string $kind, float $amount, int $expires = 0, string $note = '' ) {
		$amount = round( $amount, 2 );
		if ( $amount <= 0 || ! in_array( $kind, array( 'promo', 'owed' ), true ) || ! get_userdata( $user_id ) ) return new WP_Error( 'voltera_credit', 'Enter an amount above $0.' );
		$promo = 'promo' === $kind;
		if ( $promo && $expires <= time() ) return new WP_Error( 'voltera_credit', 'Choose an end date in the future for promo credit.' );
		if ( $promo && self::campaign_ended_for( $user_id ) ) return new WP_Error( 'voltera_credit', 'This customer\'s earlier promo credit has just ended and is being removed. Try again in a few minutes.' );
		if ( $promo && ! function_exists( 'as_schedule_single_action' ) ) return new WP_Error( 'voltera_credit', 'Promo credit cannot be given right now.' );

		$now   = time();
		$entry = new \ACFWF\Models\Objects\Store_Credit_Entry();
		$entry->set_prop( 'user_id', $user_id );
		$entry->set_prop( 'type', 'increase' );
		$entry->set_prop( 'action', 'admin_increase' );
		$entry->set_prop( 'object_id', get_current_user_id() );
		$entry->set_prop( 'amount', $amount );
		$entry->set_prop( 'note', trim( ( $promo ? 'Promo credit, ends ' . wp_date( 'M j, Y', $expires ) : 'Owed credit' ) . ( '' === $note ? '' : ': ' . $note ) ) );
		$saved = $entry->save( true );
		if ( is_wp_error( $saved ) ) return $saved;
		ACFWF()->Store_Credits_Calculate->get_customer_balance( $user_id, true );
		if ( ! $promo ) return $entry;

		$campaign = self::campaign_for( $user_id ) ?? array( 'amount' => 0.0, 'loaded_at' => $now, 'key' => '' );
		$key      = 0 === strpos( $campaign['key'], self::SIGNUP_PREFIX ) ? $campaign['key'] : self::STAFF_PREFIX . $user_id;
		unset( $campaign['key'] );
		$campaign['label']                    = 'Promo credit';
		$campaign['expires_at']               = $expires;
		$campaign['adds'][ $entry->get_id() ] = $amount;
		$campaigns                            = get_option( self::CAMPAIGNS, array() );
		$campaigns                            = is_array( $campaigns ) ? $campaigns : array();
		$campaigns[ $key ]                    = $campaign;
		update_option( self::CAMPAIGNS, $campaigns, false );
		update_user_meta( $user_id, self::CAMPAIGN_META, $key );
		update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'active' );
		as_schedule_single_action( $expires, self::EXPIRE_HOOK, array( $key ), 'voltera' );
		return $entry;
	}

	/**
	 * For staff: takes credit of one kind off, never more than there is of it.
	 *
	 * @return true|WP_Error
	 */
	public static function remove_credit( int $user_id, string $kind, float $amount, string $note = '' ) {
		$amount = round( $amount, 2 );
		ACFWF()->Store_Credits_Calculate->get_customer_balance( $user_id, true );
		$have   = self::credit_kinds( $user_id )[ $kind ] ?? 0.0;
		if ( $amount <= 0 ) return new WP_Error( 'voltera_credit', 'Enter an amount above $0.' );
		if ( $amount > $have ) return new WP_Error( 'voltera_credit', sprintf( 'This customer has only %1$s in %2$s credit.', self::money( $have ), $kind ) );
		$taken = self::take_off( $user_id, $amount, ( 'promo' === $kind ? 'Promo' : 'Owed' ) . ' credit removed' . ( '' === $note ? '' : ': ' . $note ) );
		if ( is_wp_error( $taken ) ) return $taken;
		ACFWF()->Store_Credits_Calculate->get_customer_balance( $user_id, true );
		self::set_promo_part( $user_id, (int) $taken, 'promo' === $kind ? $amount : 0.0 );
		return true;
	}

	/** @return int|bool|WP_Error */
	private static function take_off( int $user_id, float $amount, string $note ) {
		$entry = new \ACFWF\Models\Objects\Store_Credit_Entry();
		$entry->set_prop( 'user_id', $user_id );
		$entry->set_prop( 'type', 'decrease' );
		$entry->set_prop( 'action', 'admin_decrease' );
		$entry->set_prop( 'amount', $amount );
		$entry->set_prop( 'note', $note );
		return $entry->save( true );
	}

	/**
	 * Ends a campaign: takes off the promo credit each of its customers has
	 * left. Owed credit stays. Runs in rounds of 100 until every customer is done.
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
		foreach ( $users as $user_id ) {
			$user_id = (int) $user_id;
			try {
				$promo  = self::promo_for( $user_id );
				$remove = self::credit_kinds( $user_id )['promo'];
				if ( $remove > 0 && is_wp_error( self::take_off( $user_id, $remove, $campaign['label'] . ' expired' ) ) ) {
					update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'error' );
					continue;
				}
				$held = array_filter( $promo['held'] ?? array() );
				if ( $held ) {
					$ended = get_user_meta( $user_id, self::ENDED_META, true );
					update_user_meta( $user_id, self::ENDED_META, array( 'label' => $campaign['label'], 'held' => $held + ( is_array( $ended ) ? (array) ( $ended['held'] ?? array() ) : array() ) ) );
				}
				delete_user_meta( $user_id, self::SPLIT_META );
				update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'expired' );
			} catch ( \Throwable $error ) {
				update_user_meta( $user_id, self::CAMPAIGN_STATUS, 'error' );
			}
		}
		if ( 100 === count( $users ) ) {
			as_schedule_single_action( time() + 30, self::EXPIRE_HOOK, array( $key ), 'voltera' );
		} elseif ( 0 === strpos( $key, self::SIGNUP_PREFIX ) || 0 === strpos( $key, self::STAFF_PREFIX ) ) {
			// A customer's own campaign is finished: drop it so the option stays small.
			$campaigns = get_option( self::CAMPAIGNS, array() );
			unset( $campaigns[ $key ] );
			update_option( self::CAMPAIGNS, $campaigns, false );
		}
	}

	/**
	 * /wc/store/v1/products (and ?rest_route=) answers 403 to the public. The
	 * storefront's server proves itself with X-Voltera-Gate, the same signature
	 * as mu-plugins/voltera-prism-access.php; signed-in users (admin, checkout)
	 * still read it. Any doubt about the signature means closed, never an error page.
	 */
	public static function close_product_list( $result, $server = null, $request = null ) {
		if ( null !== $result || ! $request instanceof WP_REST_Request ) return $result;
		if ( 1 !== preg_match( '#^/wc/store(/v\d+)?/products(/|$)#', (string) $request->get_route() ) ) return $result;
		if ( is_user_logged_in() ) return $result;
		$given  = $_SERVER['HTTP_X_VOLTERA_GATE'] ?? ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- only compared.
		$secret = class_exists( 'NVM_Headless_Bridge' ) ? (string) NVM_Headless_Bridge::secret() : '';
		if ( is_string( $given ) && 64 === strlen( $given ) && strlen( $secret ) >= 32
			&& hash_equals( hash_hmac( 'sha256', 'voltera-prism|server|v1', $secret ), $given ) ) {
			return $result;
		}
		return new WP_Error( 'voltera_products_private', 'Sign in to view products.', array( 'status' => 403 ) );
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
			if ( ! is_array( $fragments ) || empty( $fragments[ $selector ] ) || ! is_user_logged_in() ) return $fragments;
			$text = self::minimum_text();
			if ( '' === $text ) return $fragments;
			$note = sprintf(
				'<span class="voltera-credit-minimum-inline" style="display:block;margin-top:8px;padding:9px 11px;border:1px solid #D8B46A;border-radius:10px;background:#FFF6E3;color:#5b4718;font-size:13px;line-height:1.45">%s</span>',
				$text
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

	/**
	 * What the $100 promo credit rule counts: products_subtotal() less coupons
	 * (VOLTERA15, cart discount rules) and promotion fees such as Christmas
	 * 10%. Not taken off: store credit, which pays like a gift card, and the
	 * Zelle / Cash App / Venmo payment discount, an extra on top (client,
	 * 2026-12-29). Shipping and tax never count. If anything here fails, the
	 * subtotal before coupons is used, as before.
	 */
	private static function credit_subtotal(): float {
		$products = self::products_subtotal();
		if ( $products <= 0 ) return $products;
		try {
			$cart     = WC()->cart;
			$with_tax = wc_prices_include_tax();
			$credit   = function_exists( 'ACFWF' ) ? wc_format_coupon_code( (string) ACFWF()->Store_Credits_Checkout->get_store_credit_coupon_code() ) : '';
			$taxes    = (array) $cart->get_coupon_discount_tax_totals();
			$subtotal = $products;
			foreach ( (array) $cart->get_coupon_discount_totals() as $code => $amount ) {
				if ( '' !== $credit && wc_format_coupon_code( (string) $code ) === $credit ) continue;
				$subtotal -= (float) $amount + ( $with_tax ? (float) ( $taxes[ $code ] ?? 0 ) : 0 );
			}
			foreach ( (array) $cart->get_fees() as $fee ) {
				$amount = (float) ( $fee->amount ?? 0 );
				if ( $amount >= 0 ) continue;
				$payment = class_exists( 'Voltera_Checkout_Experience' )
					? Voltera_Checkout_Experience::is_payment_discount( $fee )
					: (bool) preg_match( '/discount for using|payment/i', (string) ( $fee->name ?? '' ) );
				if ( ! $payment ) $subtotal += $amount;
			}
			return round( max( 0, $subtotal ), 2 );
		} catch ( \Throwable $error ) {
			return $products;
		}
	}

	/** For a cart below the minimum: what the customer's promo credit still needs. Safe HTML, or '' when there is nothing to say. */
	private static function minimum_text(): string {
		$user_id  = get_current_user_id();
		$subtotal = self::credit_subtotal();
		if ( $subtotal <= 0 || $subtotal >= self::CREDIT_MIN_SUBTOTAL || self::campaign_ended_for( $user_id ) ) return '';
		$kinds = self::credit_kinds( $user_id );
		if ( $kinds['promo'] <= 0 ) return '';
		$text = sprintf(
			'Your <strong>%1$s</strong> promo credit can be used on orders of %2$s or more in products after coupons. Add <strong>%3$s</strong> more to use it.',
			esc_html( self::money( $kinds['promo'] ) ),
			esc_html( self::money( self::CREDIT_MIN_SUBTOTAL ) ),
			esc_html( self::money( self::CREDIT_MIN_SUBTOTAL - $subtotal ) )
		);
		if ( $kinds['owed'] > 0 ) $text .= sprintf( ' Your other <strong>%s</strong> has no minimum.', esc_html( self::money( $kinds['owed'] ) ) );
		return $text;
	}

	private static function money( float $amount ): string {
		return '$' . number_format( $amount, 2 );
	}

	/** Refuses store credit when none of it can be used on this cart. */
	public static function credit_minimum( $is_valid, $amount = 0, $cart_total = 0 ) {
		// An amount of 0 takes the credit off, which is always allowed.
		if ( true !== $is_valid || (float) $amount <= 0 ) return $is_valid;
		$user_id  = self::cart_user();
		$subtotal = self::credit_subtotal();
		if ( self::usable_credit( $user_id, $subtotal ) > 0 ) return $is_valid;
		if ( self::campaign_ended_for( $user_id ) ) {
			return new WP_Error( 'voltera_store_credit_campaign_ended', 'This store credit offer has ended.', array( 'status' => 400 ) );
		}
		return new WP_Error(
			'voltera_store_credit_minimum',
			sprintf(
				'Promo credit can be used on orders of %1$s or more in products after coupons. Add %2$s more to use it.',
				self::money( self::CREDIT_MIN_SUBTOTAL ),
				self::money( max( 0, self::CREDIT_MIN_SUBTOTAL - $subtotal ) )
			),
			array( 'status' => 400 )
		);
	}

	/** Below the minimum only the owed part of the balance is applied. */
	public static function cap_redeem_amount( $amount ) {
		return (float) $amount > 0 ? min( (float) $amount, self::usable_credit( self::cart_user(), self::credit_subtotal() ) ) : $amount;
	}

	/** Lowers applied store credit, or takes it off, when the cart no longer allows all of it. */
	public static function drop_credit_below_minimum( $cart ): void {
		static $running = false;
		if ( $running || ! $cart instanceof WC_Cart || ! function_exists( 'ACFWF' ) || ! WC()->session ) return;
		try {
			$checkout = ACFWF()->Store_Credits_Checkout;
			$code     = $checkout->get_store_credit_coupon_code();
			if ( ! $code || ! $cart->has_discount( $code ) ) return;
			$name    = $checkout->get_store_credit_session_name();
			$applied = WC()->session->get( $name, null );
			$usable  = self::usable_credit( self::cart_user(), self::credit_subtotal() );
			if ( is_array( $applied ) && (float) ( $applied['amount'] ?? 0 ) <= $usable ) return;
			$running = true;
			if ( is_array( $applied ) && $usable > 0 ) {
				$applied['amount'] = $usable;
				WC()->session->set( $name, $applied );
			} else {
				$cart->remove_coupon( $code );
				$checkout->clear_store_credit_session();
				// Not a choice the customer made: auto-apply may add it back once the cart reaches the minimum.
				WC()->session->set( 'acfw_store_credits_manually_removed', null );
			}
			$cart->calculate_totals();
		} catch ( \Throwable $error ) {
			// Checkout carries on; the credit stays as it was.
		} finally {
			$running = false;
		}
	}

	/**
	 * The payment page of an unpaid order: the same limit as checkout. Advanced
	 * Coupons first gives back what the order already holds, so that counts too.
	 */
	public static function cap_order_pay(): void {
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- only lowers the amount; Advanced Coupons checks the nonce next
		$user_id = get_current_user_id();
		$order   = wc_get_order( absint( $_POST['order_id'] ?? 0 ) );
		$amount  = (float) wp_unslash( $_POST['amount'] ?? 0 );
		if ( $amount <= 0 || ! $order instanceof WC_Order || ! $user_id || (int) $order->get_customer_id() !== $user_id ) return;
		$promo = self::promo_for( $user_id );
		if ( null === $promo ) return;
		$subtotal = self::order_products_subtotal( $order );
		if ( $subtotal >= self::CREDIT_MIN_SUBTOTAL && ! self::campaign_ended_for( $user_id ) ) return;
		$held   = (float) ACFWF()->Store_Credits_Calculate->get_net_store_credits_discount_for_order( $order );
		$usable = self::credit_kinds( $user_id )['owed'] + max( 0, $held - ( $promo['held'][ $order->get_id() ] ?? 0 ) );
		if ( $usable <= 0 ) {
			wp_send_json( array(
				'status'    => 'fail',
				'error_msg' => sprintf( 'Promo credit can be used on orders of %s or more in products after coupons.', self::money( self::CREDIT_MIN_SUBTOTAL ) ),
			) );
		}
		$_POST['amount'] = (string) min( $amount, $usable );
		// phpcs:enable
	}

	/** At checkout, a customer with promo credit and a cart below the minimum is told how much to add. */
	public static function credit_minimum_notice(): void {
		try {
			if ( ! is_user_logged_in() || ! function_exists( 'ACFWF' ) ) return;
			$text = self::minimum_text();
			if ( '' === $text ) return;
			printf(
				'<div class="voltera-credit-minimum" style="margin:0 0 16px;padding:12px 14px;border:1px solid #D8B46A;border-radius:12px;background:#FFF6E3;color:#5b4718;font-size:14px;line-height:1.45">%s</div>',
				$text // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped in minimum_text()
			);
		} catch ( \Throwable $error ) {
			// No note; checkout is unaffected.
		}
	}

	/**
	 * Adds `store_credit` (Advanced Coupons balance, in dollars), and the part of
	 * it that is promo credit with its end date (Unix), to the account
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
			if ( function_exists( 'ACFWF' ) ) {
				$campaign = self::campaign_for( $id );
				$data['user']['store_credit_promo']         = self::credit_kinds( $id )['promo'];
				$data['user']['store_credit_promo_expires'] = null === $campaign ? null : (int) $campaign['expires_at'];
			}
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

// The staff screen for the two kinds of credit.
if ( is_admin() && is_readable( __DIR__ . '/credit-admin.php' ) ) require_once __DIR__ . '/credit-admin.php';
