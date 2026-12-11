<?php
/**
 * Sends visitors of the old WordPress pages to the storefront.
 *
 * The switch is Headless Core's own ("traffic owner"). While that is off this
 * does nothing. While it is on, this replaces that plugin's redirect for every
 * page but the checkout: the storefront already knows every old address
 * (src/old-links.js), so each visitor keeps the address and query they came
 * with. That keeps affiliate links, ad tags and password reset keys.
 *
 * The partner pages live only here, and the storefront sends visitors to them,
 * so they are never redirected: that would go round in circles.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Storefront_Redirect {

	public static function boot(): void {
		// Added late, so that it runs after everything else at 0 (maintenance, wc-ajax, sitemaps, tags).
		add_action( 'wp', static function (): void {
			add_action( 'template_redirect', array( self::class, 'route' ), 0 );
		}, 99 );
	}

	public static function route(): void {
		if ( ! class_exists( 'NVM_Headless_Bridge' ) || ! class_exists( 'NVM_Storefront_Router' ) ) return;
		if ( ! NVM_Headless_Bridge::nextjs_owns_traffic() || ! NVM_Headless_Bridge::production_origin_ready() ) return;
		if ( ! function_exists( 'is_checkout' ) ) return;

		if ( is_checkout() ) {
			// A cart brought back by a recovery email arrives without the storefront.
			if ( function_exists( 'WC' ) && WC()->session && WC()->session->get( 'rtfl_recovered_by_retainful' ) ) self::stay();
			return;
		}

		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- only matched, and escaped before use.
		$uri  = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_unslash( $_SERVER['REQUEST_URI'] ) : '/';
		$path = (string) wp_parse_url( $uri, PHP_URL_PATH );

		self::stay();
		if ( self::must_stay( $path ) || ! self::belongs_to_storefront( $path ) ) return;

		$origin = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		if ( 0 !== strpos( $origin, 'https://' ) ) return;

		nocache_headers();
		wp_redirect( esc_url_raw( $origin . '/' . ltrim( $uri, '/' ) ), 302, 'Voltera Commerce' );
		exit;
	}

	/** Headless Core's own redirect is not used for this request. */
	private static function stay(): void {
		remove_action( 'template_redirect', array( 'NVM_Storefront_Router', 'route_customer_request' ), 4 );
	}

	private static function must_stay( string $path ): bool {
		if ( preg_match( '#^/affiliate-(area|login|registration)(/|$)#', $path ) ) return true;
		$method = isset( $_SERVER['REQUEST_METHOD'] ) ? strtoupper( sanitize_key( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) ) : 'GET';
		if ( ! in_array( $method, array( 'GET', 'HEAD' ), true ) ) return true;
		if ( ! empty( $_SERVER['HTTP_X_NVM_BRIDGE_KEY'] ) ) return true;
		if ( is_feed() || is_preview() || is_customize_preview() ) return true;
		foreach ( array( 'fingrid_webhook', 'sitemap', 'wc-api' ) as $var ) {
			if ( '' !== (string) get_query_var( $var ) ) return true;
		}
		// phpcs:disable WordPress.Security.NonceVerification -- only whether a payment, editor or handoff is under way.
		foreach ( array_keys( $_GET ) as $key ) {
			if ( preg_match( '/^(nvm[-_]|wc-ajax$|wc-api$|maef_|vsbf_|mtkc$|elementor|preview|customize|rest_route$|add-to-cart$|retainful)/', (string) $key ) ) return true;
		}
		// phpcs:enable
		return false;
	}

	private static function belongs_to_storefront( string $path ): bool {
		if ( preg_match( '#^/(product|product-category|product-tag|coa-library|shop|cart|my-account)(/|$)#', $path ) ) return true;
		if ( preg_match( '#/ref/[^/]+(/[^/]+)?/?$#', $path ) ) return true;
		return is_front_page() || is_home() || is_search() || ( is_page() && ! is_page( 'retainful-embed-test' ) );
	}
}

Voltera_Storefront_Redirect::boot();
