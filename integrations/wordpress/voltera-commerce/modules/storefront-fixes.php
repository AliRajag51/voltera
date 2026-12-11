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
