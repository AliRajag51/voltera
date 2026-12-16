<?php
/**
 * Daily Drop: one product (or several) at a fixed price for one day.
 *
 * Each drop runs from midnight to midnight in the store's time zone (Central).
 * While it runs, the product simply costs the drop price everywhere: no code,
 * no scheduled job, nothing to put back afterwards. The stored prices are never
 * changed, so switching this off restores them at once.
 *
 * A dropped item takes no part in BOGO, coupons, bundle prices or the payment
 * method discount. Everything else in the cart still does. There is no limit
 * per customer.
 *
 * Option "voltera_daily_drop_enabled":  "yes" to run it; anything else is off.
 * Option "voltera_daily_drop_schedule": [ "2026-12-17" => [ [ id, price ], ... ] ]
 *   with the product ID, or the variation ID for one strength.
 *
 * Testing: a request that carries the storefront's secret bridge key may name a
 * moment in X-Voltera-Drop-At (Unix time). Only that request sees the drop of
 * that moment, whether or not the offer is switched on.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Daily_Drop {

	public const ENABLED  = 'voltera_daily_drop_enabled';
	public const SCHEDULE = 'voltera_daily_drop_schedule';

	private const PAYMENT_DISCOUNT = '/^discount for using (zelle|venmo|cash app)/i';

	/** A test moment; null is the real clock. Set by tests only. */
	public static ?int $test_at = null;

	private static bool $reading = false;

	public static function boot(): void {
		foreach ( array( 'product', 'product_variation' ) as $type ) {
			add_filter( "woocommerce_{$type}_get_price", array( self::class, 'price' ), 1000, 2 );
			add_filter( "woocommerce_{$type}_get_sale_price", array( self::class, 'price' ), 1000, 2 );
			add_filter( "woocommerce_{$type}_get_regular_price", array( self::class, 'retail' ), 1000, 2 );
		}
		add_filter( 'woocommerce_variation_prices_price', array( self::class, 'price' ), 1000, 2 );
		add_filter( 'woocommerce_variation_prices_sale_price', array( self::class, 'price' ), 1000, 2 );
		add_filter( 'woocommerce_variation_prices_regular_price', array( self::class, 'retail' ), 1000, 2 );
		add_filter( 'woocommerce_get_variation_prices_hash', array( self::class, 'prices_hash' ) );

		// No BOGO: not counted, not discounted, no free match.
		foreach ( array(
			'advanced_woo_discount_rules_calculate_discount_for_cart_item',
			'advanced_woo_discount_rules_include_cart_item_to_count_quantity',
			'advanced_woo_discount_rules_process_cart_item_for_cheapest_rule',
			'advanced_woo_discount_rules_process_cart_item_for_buy_x_get_y_limited_discounts',
		) as $hook ) {
			add_filter( $hook, array( self::class, 'no_bogo' ), PHP_INT_MAX, 2 );
		}

		// Coupons stay valid and work on the rest of the cart.
		add_filter( 'woocommerce_coupon_get_items_to_apply', array( self::class, 'no_coupon' ), 1000, 2 );

		// After the last of the theme's own corrections to that discount.
		add_action( 'wp_loaded', static function (): void {
			add_action( 'woocommerce_cart_calculate_fees', array( self::class, 'no_payment_discount' ), PHP_INT_MAX );
		}, PHP_INT_MAX );

		add_action( 'woocommerce_checkout_create_order_line_item', array( self::class, 'order_meta' ), 50, 3 );
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/* ------------------------------------------------------------ schedule */

	/** The moment this request is about, and whether drops apply to it. */
	private static function moment(): ?int {
		static $header = false;

		if ( null !== self::$test_at ) {
			return self::$test_at;
		}
		if ( false === $header ) {
			$header = null;
			$at     = (string) ( $_SERVER['HTTP_X_VOLTERA_DROP_AT'] ?? '' );
			$key    = (string) ( $_SERVER['HTTP_X_NVM_BRIDGE_KEY'] ?? '' );
			if ( ctype_digit( $at ) && '' !== $key && class_exists( 'NVM_Headless_Bridge' )
				&& hash_equals( NVM_Headless_Bridge::secret(), $key ) ) {
				$header = (int) $at;
			}
		}
		if ( null !== $header ) {
			return $header;
		}
		return 'yes' === get_option( self::ENABLED, 'no' ) ? time() : null;
	}

	private static function schedule(): array {
		$schedule = get_option( self::SCHEDULE, array() );
		return is_array( $schedule ) ? $schedule : array();
	}

	/** Today's drops: product or variation ID => price. */
	public static function active(): array {
		static $cache = array();

		$at = self::moment();
		if ( null === $at ) {
			return array();
		}
		$date = wp_date( 'Y-m-d', $at );
		if ( ! isset( $cache[ $date ] ) ) {
			$cache[ $date ] = array();
			foreach ( (array) ( self::schedule()[ $date ] ?? array() ) as $drop ) {
				$id    = (int) ( $drop['id'] ?? 0 );
				$price = (float) ( $drop['price'] ?? 0 );
				if ( $id > 0 && $price > 0 ) {
					$cache[ $date ][ $id ] = $price;
				}
			}
		}
		return $cache[ $date ];
	}

	/** The shop price without the drop: what the customer would pay otherwise. */
	private static function shop_price( $product ): float {
		return (float) $product->get_price( 'edit' );
	}

	/* -------------------------------------------------------------- prices */

	/** The storefront reads stored prices here and adds the drop itself. */
	private static function is_catalogue_read(): bool {
		return defined( 'REST_REQUEST' ) && REST_REQUEST
			&& false !== strpos( (string) ( $_SERVER['REQUEST_URI'] ?? '' ), '/wc/v3/' );
	}

	/** Whether the drop price applies to this copy of the product. */
	private static function drop_for( $product ): ?float {
		if ( ! $product instanceof WC_Product ) {
			return null;
		}
		$price = self::active()[ $product->get_id() ] ?? null;
		if ( null === $price || self::is_catalogue_read() ) {
			return null;
		}
		// A price set on a cart line (a free gift, for one) is left alone.
		if ( array_key_exists( 'price', $product->get_changes() ) ) {
			return null;
		}
		// Never dearer than the shop.
		return $price < self::shop_price( $product ) ? $price : null;
	}

	public static function price( $value, $product = null ) {
		return self::drop_for( $product ) ?? $value;
	}

	public static function retail( $value, $product = null ) {
		return null === self::drop_for( $product ) ? $value : self::shop_price( $product );
	}

	public static function prices_hash( $hash ) {
		$hash   = (array) $hash;
		$hash[] = self::active();
		return $hash;
	}

	/* ------------------------------------------------------ other discounts */

	private static function is_drop_line( $item ): bool {
		return is_array( $item ) && isset( $item['data'] )
			&& empty( $item['wdr_free_product'] ) && null !== self::drop_for( $item['data'] );
	}

	public static function no_bogo( $value, $item = null ) {
		return self::is_drop_line( $item ) ? false : $value;
	}

	public static function no_coupon( $items, $coupon = null ) {
		// A coupon without an ID is store credit: the customer's own money.
		if ( ! is_array( $items ) || ! $coupon instanceof WC_Coupon || ! $coupon->get_id() ) {
			return $items;
		}
		return array_filter( $items, static fn ( $item ) => ! self::is_drop_line( $item->object ?? null ) );
	}

	/** "Pay with Venmo, save 5%" counts everything but the dropped items. */
	public static function no_payment_discount( $cart ): void {
		if ( ! is_object( $cart ) || ! self::active() ) {
			return;
		}
		$dropped = 0.0;
		foreach ( $cart->get_cart() as $item ) {
			if ( self::is_drop_line( $item ) ) {
				$dropped += (float) ( $item['line_total'] ?? 0 );
			}
		}
		if ( $dropped <= 0 ) {
			return;
		}
		$goods = (float) $cart->get_subtotal() - (float) $cart->get_discount_total();
		foreach ( $cart->fees_api()->get_fees() as $fee ) {
			if ( $goods > 0 && (float) $fee->amount < 0 && preg_match( self::PAYMENT_DISCOUNT, wp_strip_all_tags( (string) $fee->name ) ) ) {
				$fee->amount = round( (float) $fee->amount * max( 0, $goods - $dropped ) / $goods, 2 );
				$fee->total  = $fee->amount;
			}
		}
	}

	/** On the order, so staff can see why the price was low. */
	public static function order_meta( $line, $key, $values ): void {
		if ( self::is_drop_line( $values ) ) {
			$line->delete_meta_data( 'Bundle & Save' );
			$line->add_meta_data( 'Promotion', 'Daily Drop, ' . wp_date( 'F j', self::moment() ), true );
		}
	}

	/* ---------------------------------------------------------- storefront */

	/** The whole schedule, future days too: for the storefront's server only. */
	public static function routes(): void {
		if ( ! class_exists( 'NVM_Headless_Bridge' ) ) {
			return;
		}
		register_rest_route( 'nvm/v1', '/daily-drops', array(
			'methods'             => 'POST',
			'callback'            => static function () {
				$days = array();
				foreach ( self::schedule() as $date => $drops ) {
					$items = array();
					foreach ( (array) $drops as $drop ) {
						$items[] = array(
							'id'    => (int) ( $drop['id'] ?? 0 ),
							'price' => (float) ( $drop['price'] ?? 0 ),
						);
					}
					$days[] = array( 'date' => (string) $date, 'items' => $items );
				}
				return rest_ensure_response( array(
					'enabled' => 'yes' === get_option( self::ENABLED, 'no' ),
					'days'    => $days,
				) );
			},
			'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
		) );
	}
}

Voltera_Daily_Drop::boot();
