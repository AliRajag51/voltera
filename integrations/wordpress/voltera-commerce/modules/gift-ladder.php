<?php
/**
 * Voltera Gift Rewards: spend $150, $250, $350 and $500 and choose one free gift at each
 * level (client, 2026-12-25). Levels add up: a $500 cart chooses four gifts.
 *
 * Also here: New Year 35% off everything from January 1, 2027 (Pacific), a discount line on what the
 * goods cost after every other offer and coupon.
 *
 * What counts is what the shopper pays for goods after every discount and
 * coupon. The discount for a payment method is left out, so a gift does not
 * disappear when the shopper picks one at checkout. A gift is an ordinary cart
 * line at $0 that carries its level; it leaves the cart when the spend drops
 * below that level. Gifts never count towards, or get matched by, the BOGO.
 *
 * Customers have the gifts from December 25, 2026 (Central), ongoing with no end
 * date (client, 2027-01-01). Administrators can preview them on any day.
 *
 * Option "voltera_gift_ladder_audience": "off" (default), "admins" or "all".
 * It decides who sees the gifts; the 35% off is for everyone.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Gift_Ladder {

	public const AUDIENCE = 'voltera_gift_ladder_audience';
	private const NS      = 'voltera-gift-ladder';
	private const FLAG    = 'vgl_gift'; // The level the gift belongs to, in dollars.

	/**
	 * Voltera Gift Rewards: ongoing from January 1, 2027, no end date (client,
	 * 2027-01-01). ENDS only keeps the date check in place.
	 */
	private const STARTS = '2026-12-25T00:00:00-06:00';
	private const ENDS   = '2099-12-31T23:59:59-08:00';

	/** New Year 35% off, everyone, from midnight Pacific on January 1, 2027, until further notice. */
	private const PERCENT_STARTS = '2027-01-01T00:00:00-08:00';

	/** Spend => product or variation IDs. The storefront's copy is src/data/gift-tiers.js. */
	public const TIERS = array(
		// Levels moved to 150 / 250 / 350 / 500 (client, 2027-01-01); each keeps its list.
		150 => array( 844, 866, 4581, 3620, 1738, 4583, 4580 ), // 4581: PDRN syringe (client, 2026-12-25). 4580: lip balm (client, 2026-12-26).
		250 => array( 3645, 3624, 865, 874, 836, 1734 ),
		350 => array( 838, 903, 4579, 1124, 2133, 881 ), // 903: VLS-3RT 10mg, in place of the 20mg (905), out of stock (client, 2026-12-31).
		500 => array( 2736, 2134, 907, 876, 4579, 1204 ), // 2736 is the PT-141 spray.
	);

	private const PERCENT      = 35;
	private const PERCENT_NAME = 'New Year 35% off';

	private static bool $busy   = false;
	private static bool $adding = false;

	public static function boot(): void {
		add_action( 'woocommerce_before_calculate_totals', array( self::class, 'price_gifts' ), PHP_INT_MAX );
		add_action( 'woocommerce_after_calculate_totals', array( self::class, 'sync' ), 1600 );
		add_filter( 'woocommerce_add_cart_item_data', array( self::class, 'reject_outside_flag' ), PHP_INT_MAX );
		add_action( 'woocommerce_cart_calculate_fees', array( self::class, 'ten_percent' ), 5 );
		add_action( 'rest_api_init', array( self::class, 'routes' ) );

		// No BOGO: not counted, not discounted, no free match.
		foreach ( array( 'advanced_woo_discount_rules_get_cart', 'advanced_woo_discount_rules_get_cart_items' ) as $hook ) {
			add_filter( $hook, array( self::class, 'without_gifts' ), PHP_INT_MAX );
		}
		foreach ( array(
			'advanced_woo_discount_rules_calculate_discount_for_cart_item',
			'advanced_woo_discount_rules_include_cart_item_to_count_quantity',
			'advanced_woo_discount_rules_process_cart_item_for_cheapest_rule',
			'advanced_woo_discount_rules_process_cart_item_for_buy_x_get_y_limited_discounts',
		) as $hook ) {
			add_filter( $hook, array( self::class, 'skip_gift' ), PHP_INT_MAX, 2 );
		}
		add_filter( 'advanced_woo_discount_rules_discounted_price_of_cart_item', array( self::class, 'stay_free' ), PHP_INT_MAX, 2 );

		add_filter( 'woocommerce_store_api_product_quantity_editable', array( self::class, 'editable' ), 20, 3 );
		add_filter( 'woocommerce_store_api_cart_item_quantity_validation', array( self::class, 'locked' ), 20, 4 );
		add_filter( 'woocommerce_cart_item_quantity', array( self::class, 'quantity_text' ), 250, 3 );
		add_action( 'woocommerce_checkout_create_order_line_item', array( self::class, 'order_meta' ), 60, 3 );

		add_action( 'woocommerce_init', array( self::class, 'register_store_api' ) );
		if ( did_action( 'woocommerce_init' ) ) {
			self::register_store_api();
		}
	}

	/* ------------------------------------------------------------ audience */

	public static function is_offer_day( int $now ): bool {
		return $now >= strtotime( self::STARTS ) && $now < strtotime( self::ENDS );
	}

	private static function allowed(): bool {
		$audience = get_option( self::AUDIENCE, 'off' );
		if ( 'all' === $audience && self::is_offer_day( time() ) ) {
			return true;
		}
		if ( 'admins' !== $audience && 'all' !== $audience ) {
			return false;
		}
		$id = get_current_user_id();
		// Headless cart: WooCommerce has verified the Cart-Token, and only an
		// account's session is keyed by a user ID.
		if ( ! $id && function_exists( 'WC' ) && WC()->session ) {
			$customer = (string) WC()->session->get_customer_id();
			$id       = ctype_digit( $customer ) ? (int) $customer : 0;
		}
		$user = $id ? get_userdata( $id ) : false;

		return $user && in_array( 'administrator', (array) $user->roles, true );
	}

	/* --------------------------------------------------------------- lines */

	private static function tier_of( $item ): int {
		return is_array( $item ) ? (int) ( $item[ self::FLAG ] ?? 0 ) : 0;
	}

	private static function line_id( array $item ): int {
		return (int) ( ! empty( $item['variation_id'] ) ? $item['variation_id'] : ( $item['product_id'] ?? 0 ) );
	}

	/** 35% off what the goods cost after every other offer and coupon. */
	public static function ten_percent( $cart ): void {
		if ( time() < strtotime( self::PERCENT_STARTS ) ) {
			return;
		}
		// Everyone, signed in or not; not tied to who sees the gifts.
		if ( ! is_object( $cart ) || ( is_admin() && ! wp_doing_ajax() ) ) {
			return;
		}
		$goods = 0.0;
		foreach ( $cart->cart_contents as $item ) {
			$goods += (float) ( $item['line_total'] ?? 0 );
		}
		$off = round( $goods * self::PERCENT / 100, 2 );
		if ( $off > 0 ) {
			$cart->add_fee( self::PERCENT_NAME, -$off, true );
		}
	}

	private static function is_payment_discount( $fee ): bool {
		return (bool) preg_match( '/discount for using|payment/i', (string) ( $fee->name ?? '' ) );
	}

	/** Paid for goods, after line discounts, coupons and discount fees. */
	public static function spend( $cart ): float {
		$spend = 0.0;
		foreach ( $cart->cart_contents as $item ) {
			if ( ! self::tier_of( $item ) ) {
				$spend += (float) ( $item['line_total'] ?? 0 );
			}
		}
		foreach ( (array) $cart->get_fees() as $fee ) {
			if ( ! self::is_payment_discount( $fee ) ) {
				$spend += min( 0.0, (float) $fee->amount );
			}
		}
		return max( 0.0, round( $spend, 2 ) );
	}

	private static function available( int $id ): ?WC_Product {
		$product = wc_get_product( $id );
		return $product && 'publish' === $product->get_status() && $product->is_purchasable()
			&& $product->is_in_stock() && ! $product->is_on_backorder( 1 ) ? $product : null;
	}

	/** Only this file may mark a line as a gift. */
	public static function reject_outside_flag( $data ) {
		if ( ! self::$adding && is_array( $data ) ) {
			unset( $data[ self::FLAG ] );
		}
		return $data;
	}

	public static function price_gifts( $cart ): void {
		if ( ! is_object( $cart ) ) {
			return;
		}
		foreach ( $cart->cart_contents as $key => $item ) {
			if ( self::tier_of( $item ) ) {
				// A copy, so a paid line of the same product keeps its price.
				$cart->cart_contents[ $key ]['data'] = clone $item['data'];
				$cart->cart_contents[ $key ]['data']->set_price( 0 );
			}
		}
	}

	/** One valid gift per level reached; anything else goes. */
	public static function sync( $cart ): void {
		if ( self::$busy || self::$adding || ! is_object( $cart ) || ( is_admin() && ! wp_doing_ajax() ) ) {
			return;
		}
		if ( ! array_filter( $cart->cart_contents, array( self::class, 'tier_of' ) ) ) {
			return; // Every cart without a ladder gift stops here.
		}

		self::$busy = true;
		try {
			$allowed = self::allowed();
			$spend   = self::spend( $cart );
			$seen    = array();
			$changed = false;
			foreach ( $cart->cart_contents as $key => $item ) {
				$tier = self::tier_of( $item );
				if ( ! $tier ) {
					continue;
				}
				$keep = $allowed && $spend >= $tier && ! isset( $seen[ $tier ] )
					&& in_array( self::line_id( $item ), self::TIERS[ $tier ] ?? array(), true );
				if ( ! $keep ) {
					$changed = $cart->remove_cart_item( $key ) || $changed;
					continue;
				}
				$seen[ $tier ] = true;
				if ( 1 !== (int) $item['quantity'] ) {
					$cart->set_quantity( $key, 1, false );
					$changed = true;
				}
			}
			if ( $changed ) {
				$cart->calculate_totals();
			}
		} catch ( \Throwable $error ) {
			self::log( $error );
		} finally {
			self::$busy = false;
		}
	}

	/* ---------------------------------------------------------------- BOGO */

	public static function without_gifts( $items ) {
		return is_array( $items ) ? array_filter( $items, static fn ( $item ) => ! self::tier_of( $item ) ) : $items;
	}

	public static function skip_gift( $value, $item = null ) {
		return self::tier_of( $item ) ? false : $value;
	}

	public static function stay_free( $price, $item = null ) {
		return self::tier_of( $item ) ? 0 : $price;
	}

	/* --------------------------------------------------------------- locks */

	public static function editable( $editable, $product, $item = null ) {
		return self::tier_of( $item ) ? false : $editable;
	}

	public static function locked( $valid, $quantity, $product = null, $item = null ) {
		return self::tier_of( $item ) && 1 !== (int) $quantity
			? new WP_Error( 'voltera_gift_locked', 'A free gift is limited to one.' )
			: $valid;
	}

	public static function quantity_text( $html, $key, $item = array() ) {
		return self::tier_of( $item ) ? '<span>1 gift</span>' : $html;
	}

	public static function order_meta( $line, $key, $values ): void {
		$tier = self::tier_of( $values );
		if ( $tier ) {
			$line->delete_meta_data( 'Bundle & Save' );
			$line->add_meta_data( 'Promotion', sprintf( 'Free gift, $%d level', $tier ), true );
		}
	}

	/* ----------------------------------------------------------- Store API */

	public static function register_store_api(): void {
		static $done = false;
		if ( $done || ! function_exists( 'woocommerce_store_api_register_endpoint_data' )
			|| ! function_exists( 'woocommerce_store_api_register_update_callback' ) ) {
			return;
		}
		$done = true;

		foreach ( array( 'cart' => 'cart_payload', 'cart-item' => 'item_payload' ) as $endpoint => $callback ) {
			woocommerce_store_api_register_endpoint_data( array(
				'endpoint'        => $endpoint,
				'namespace'       => self::NS,
				'data_callback'   => array( self::class, $callback ),
				'schema_callback' => static fn () => array(),
				'schema_type'     => ARRAY_A,
			) );
		}
		woocommerce_store_api_register_update_callback( array(
			'namespace' => self::NS,
			'callback'  => array( self::class, 'handle' ),
		) );
	}

	/** What the storefront may show this shopper. */
	public static function cart_payload(): array {
		try {
			$cart = WC()->cart;
			if ( ! $cart || ! self::allowed() ) {
				return array( 'active' => false );
			}
			$chosen = array();
			foreach ( $cart->cart_contents as $item ) {
				if ( self::tier_of( $item ) ) {
					$chosen[ self::tier_of( $item ) ] = self::line_id( $item );
				}
			}
			$tiers = array();
			foreach ( self::TIERS as $min => $ids ) {
				$tiers[] = array(
					'min'    => $min,
					'chosen' => $chosen[ $min ] ?? 0,
					'gifts'  => array_values( array_filter( $ids, static fn ( $id ) => null !== self::available( $id ) ) ),
				);
			}
			return array( 'active' => true, 'spend' => self::spend( $cart ), 'tiers' => $tiers );
		} catch ( \Throwable $error ) {
			self::log( $error );
			return array( 'active' => false );
		}
	}

	/** Who has the offer now: "all", "admins" or "" (nobody). */
	public static function audience_now(): string {
		$audience = get_option( self::AUDIENCE, 'off' );
		if ( 'all' === $audience ) {
			return self::is_offer_day( time() ) ? 'all' : '';
		}
		return 'admins' === $audience ? 'admins' : '';
	}

	/** Is this storefront sign-in an administrator's? */
	private static function is_admin_session( string $auth ): bool {
		$id   = '' !== $auth ? (int) wp_validate_auth_cookie( $auth, 'logged_in' ) : 0;
		$user = $id ? get_userdata( $id ) : false;
		return $user && in_array( 'administrator', (array) $user->roles, true );
	}

	/** Who has the offer now: for the storefront's server only. */
	public static function routes(): void {
		if ( ! class_exists( 'NVM_Headless_Bridge' ) ) {
			return;
		}
		register_rest_route( 'nvm/v1', '/gift-ladder', array(
			'methods'             => 'POST',
			'callback'            => static fn ( $request ) => rest_ensure_response( array(
				'audience' => self::audience_now(),
				'admin'    => self::is_admin_session( (string) $request->get_param( 'auth' ) ),
			) ),
			'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
		) );
	}

	public static function item_payload( $item ): array {
		return array( 'tier' => self::tier_of( $item ) );
	}

	/** { tier, id }: choose or change a level's gift. An id of 0 takes it out. */
	public static function handle( $data ): void {
		if ( ! self::allowed() ) {
			self::refuse( 'Free gifts are not available.', 403 );
		}
		$tier = absint( is_array( $data ) ? ( $data['tier'] ?? 0 ) : 0 );
		$id   = absint( is_array( $data ) ? ( $data['id'] ?? 0 ) : 0 );
		$cart = WC()->cart;
		if ( ! isset( self::TIERS[ $tier ] ) ) {
			self::refuse( 'Unknown gift level.', 400 );
		}

		$product = null;
		if ( $id ) {
			$cart->calculate_totals();
			if ( self::spend( $cart ) < $tier ) {
				self::refuse( sprintf( 'Spend $%d after discounts to choose this gift.', $tier ), 400 );
			}
			$product = in_array( $id, self::TIERS[ $tier ], true ) ? self::available( $id ) : null;
			if ( ! $product ) {
				self::refuse( 'That gift is not available. Please choose another.', 400 );
			}
		}

		$before       = $cart->cart_contents;
		$added        = true;
		self::$adding = true; // Nothing is re-checked until the swap is complete.
		try {
			foreach ( $before as $key => $item ) {
				if ( self::tier_of( $item ) === $tier ) {
					$cart->remove_cart_item( $key );
				}
			}
			if ( $product ) {
				$variation = $product->is_type( 'variation' );
				$added     = $cart->add_to_cart(
					$variation ? $product->get_parent_id() : $id,
					1,
					$variation ? $id : 0,
					$variation ? $product->get_variation_attributes() : array(),
					array( self::FLAG => $tier )
				);
			}
		} catch ( \Throwable $error ) {
			self::log( $error );
			$added = false;
		} finally {
			self::$adding = false;
		}

		wc_clear_notices();
		if ( ! $added ) {
			$cart->set_cart_contents( $before );
		}
		$cart->calculate_totals();
		if ( ! $added ) {
			self::refuse( 'That gift could not be added. Please try again.', 400 );
		}
	}

	private static function refuse( string $message, int $status ): void {
		throw new \Automattic\WooCommerce\StoreApi\Exceptions\RouteException( 'voltera_gift_refused', $message, $status );
	}

	private static function log( \Throwable $error ): void {
		if ( function_exists( 'wc_get_logger' ) ) {
			wc_get_logger()->warning(
				$error->getMessage() . ' @' . basename( $error->getFile() ) . ':' . $error->getLine(),
				array( 'source' => 'voltera-gift-ladder' )
			);
		}
	}
}

Voltera_Gift_Ladder::boot();
