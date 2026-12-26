<?php
/**
 * Plugin Name: Voltera PRISM Access
 * Description: Lets the headless storefront work with PRISM Research Access (Gate).
 * Version: 1.1.0
 *
 * PRISM Gate closes every WordPress page and API to visitors it has not
 * admitted. The storefront on www is a separate server, so:
 *
 * 1. The storefront's server is recognised by a signed header and may use the
 *    APIs it needs. The browser never has that header.
 * 2. A visitor PRISM has admitted gets a signed answer to take back to www
 *    (src/lib/prism-pass.js). PRISM's own entrance decides; this never does.
 * 3. Services that prove themselves with their own key or signature (payments,
 *    shipping, CRM, cart recovery) still reach their own endpoint.
 * 4. New product photos stay in uploads, where the storefront reads them.
 * 5. PRISM's off switch also releases checkout. Gate 0.2.5 keeps refusing orders
 *    from visitors it has not admitted even when PRA_KILL_SWITCH is on.
 * 6. PRISM Checkout stays out of shoppers' pages until VOLTERA_PRISM_CHECKOUT is
 *    'live' in wp-config.php. Connected but not in direct mode, it hides the whole
 *    checkout form behind its own panel, whichever payment method is wanted.
 *
 * Does nothing to visitors while PRISM Gate is off or not installed.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Prism_Access {

	/** What the storefront's server may call. */
	private const SERVER_ROUTES = '#^/(nvm/v1|wc/store/v1|wc/v3)(/|$)|^/wp/v2/posts$#';
	private const SERVER_AJAX   = array( 'fluentform_submit', 'wordfence_ls_authenticate' );

	/** Exact service endpoints; each one checks its own key or signature, or shows no products. */
	private const SERVICE_ROUTES = array(
		'/vs-crm/v1/api'                    => array( 'POST' ),
		'/maef/v1/create-coupon'            => array( 'POST' ),
		'/wc-zelle/v1/update-zelle-order'   => array( 'POST' ),
		'/wc-zelle/v1/sync_financial_accounts' => array( 'POST' ),
		'/wc-cashapp/v1/update-cashapp-order'  => array( 'POST' ),
		'/wc-venmo/v1/update-venmo-order'   => array( 'POST' ),
		'/metorik/v1/recover-cart'          => array( 'GET' ),
		'/retainful/v2/handshake'           => array( 'GET', 'POST' ),
		'/retainful/v2/getStoreData'        => array( 'GET', 'POST' ),
		'/retainful/v2/checkWooCommerce'    => array( 'GET' ),
		'/retainful/v2/coupons'             => array( 'GET', 'POST' ),
		'/retainful/v2/updateOptions'       => array( 'POST' ),
		'/novamira/v1/oauth/token'          => array( 'POST' ),
		'/novamira/v1/oauth/revoke'         => array( 'POST' ),
	);
	/** wc-api endpoints: ShipStation (auth key) and Retainful's cart recovery link. */
	private const SERVICE_WC_API = array( 'wc_shipstation', 'retainful' );

	private const PARTNER_PAGES = array( 'affiliate-area', 'affiliate-login', 'affiliate-registration' );

	private const ANSWER_SECONDS = 120;

	private const CHECKOUT_PLUGIN = 'prism-simple-checkout/prism-simple-checkout.php';
	/** The private test browser; only the cookie's hash is kept. */
	private const TEST_COOKIE = 'wordpress_vs_prism_test';
	private const TEST_HASH   = '7aad71425e2c3febf3360153f04562c5ed986b1aef7855314a7b97c8e01672f9';

	public static function boot(): void {
		add_filter( 'option_active_plugins', array( self::class, 'hold_back_checkout' ) );
		add_filter( 'cs_authenticated_request', array( self::class, 'allow' ), 20, 3 );
		add_filter( 'cs_public_rest_routes', array( self::class, 'service_routes' ) );
		add_filter( 'cs_public_page_ids', array( self::class, 'partner_pages' ) );
		foreach ( array( 'woocommerce_registration_errors', 'registration_errors' ) as $hook ) {
			add_filter( $hook, array( self::class, 'allow_registration' ), 30 );
		}
		add_action( 'init', array( self::class, 'keep_photos_public' ), 0 );
		add_action( 'init', array( self::class, 'release_checkout_when_off' ), 0 );
		// PRISM decides at -1000 and shows its entrance to anyone not admitted.
		add_action( 'wp', array( self::class, 'answer' ), -900 );
	}

	private static function sign( string $message ): string {
		$secret = class_exists( 'NVM_Headless_Bridge' ) ? (string) NVM_Headless_Bridge::secret() : '';
		return strlen( $secret ) < 32 ? '' : hash_hmac( 'sha256', $message, $secret );
	}

	/** The request comes from the storefront's server. */
	private static function from_storefront(): bool {
		$given = $_SERVER['HTTP_X_VOLTERA_GATE'] ?? ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- only compared.
		if ( ! is_string( $given ) || 64 !== strlen( $given ) ) return false;
		$expected = self::sign( 'voltera-prism|server|v1' );
		return '' !== $expected && hash_equals( $expected, $given );
	}

	public static function allow( $allowed, $context = '', $request = null ) {
		if ( true === $allowed ) return true;
		if ( 'rest' === $context && $request instanceof WP_REST_Request ) {
			return 1 === preg_match( self::SERVER_ROUTES, $request->get_route() ) && self::from_storefront() ? true : $allowed;
		}
		// phpcs:disable WordPress.Security.NonceVerification, WordPress.Security.ValidatedSanitizedInput -- only matched against fixed lists.
		if ( 'ajax' === $context ) {
			$action = $_REQUEST['action'] ?? '';
			return is_string( $action ) && in_array( $action, self::SERVER_AJAX, true ) && self::from_storefront() ? true : $allowed;
		}
		if ( 'wc-api' === $context ) {
			$api = $_GET['wc-api'] ?? '';
			if ( '' === $api && preg_match( '#^/wc-api/([^/?]+)/?(?:\?|$)#i', (string) ( $_SERVER['REQUEST_URI'] ?? '' ), $m ) ) $api = $m[1];
			return is_string( $api ) && in_array( strtolower( $api ), self::SERVICE_WC_API, true ) ? true : $allowed;
		}
		// phpcs:enable
		return $allowed;
	}

	public static function service_routes( $routes ) {
		return array_merge( (array) $routes, self::SERVICE_ROUTES );
	}

	/** Partner pages show no products and live only on WordPress. */
	public static function partner_pages( $ids ) {
		$ids = (array) $ids;
		foreach ( self::PARTNER_PAGES as $slug ) {
			$page = get_page_by_path( $slug );
			if ( $page ) $ids[] = (int) $page->ID;
		}
		return $ids;
	}

	/** Accounts are created on the storefront, through its server. */
	public static function allow_registration( $errors ) {
		if ( is_wp_error( $errors ) && self::from_storefront() ) $errors->remove( 'pra_registration_closed' );
		return $errors;
	}

	/** Gate would move new product photos to a private folder that www cannot read. */
	public static function keep_photos_public(): void {
		if ( ! class_exists( 'PRA_Files', false ) ) return;
		remove_action( 'add_attachment', array( 'PRA_Files', 'mark_new_attachment' ) );
		remove_filter( 'wp_generate_attachment_metadata', array( 'PRA_Files', 'seal_generated_attachment' ), 99 );
		remove_filter( 'wp_update_attachment_metadata', array( 'PRA_Files', 'queue_reseal' ), 10 );
		remove_action( 'save_post_product', array( 'PRA_Files', 'classify_product' ), 99 );
		remove_action( 'woocommerce_update_product', array( 'PRA_Files', 'classify_product' ), 99 );
	}

	/**
	 * Leaves PRISM Checkout out of a shopper's page load. Admin, cron, WP-CLI and
	 * REST (PRISM's signed payment callback) always see the real plugin list, so
	 * nothing saves a shortened one.
	 */
	public static function hold_back_checkout( $plugins ) {
		if ( ! is_array( $plugins ) || ! in_array( self::CHECKOUT_PLUGIN, $plugins, true ) ) return $plugins;
		if ( defined( 'VOLTERA_PRISM_CHECKOUT' ) && 'live' === VOLTERA_PRISM_CHECKOUT ) return $plugins;
		if ( is_admin() || wp_doing_cron() || ( defined( 'WP_CLI' ) && WP_CLI ) || self::is_rest() || self::is_test_browser() ) return $plugins;
		return array_values( array_diff( $plugins, array( self::CHECKOUT_PLUGIN ) ) );
	}

	/** REST_REQUEST is not set yet when plugins load. */
	private static function is_rest(): bool {
		$path = (string) parse_url( (string) ( $_SERVER['REQUEST_URI'] ?? '' ), PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput, WordPress.WP.AlternativeFunctions -- only compared.
		return 0 === strpos( $path, '/wp-json/' ) || isset( $_GET['rest_route'] ); // phpcs:ignore WordPress.Security.NonceVerification
	}

	private static function is_test_browser(): bool {
		$given = $_COOKIE[ self::TEST_COOKIE ] ?? ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- only compared.
		return is_string( $given ) && '' !== $given && hash_equals( self::TEST_HASH, hash( 'sha256', $given ) );
	}

	/** With Gate off nobody holds PRISM's admission, so its checkout check would refuse every order. */
	public static function release_checkout_when_off(): void {
		if ( ! class_exists( 'PRA_Purchase', false ) || ! class_exists( 'PRA_Gate', false ) || ! PRA_Gate::instance()->is_inert() ) return;
		remove_action( 'woocommerce_after_checkout_validation', array( 'PRA_Purchase', 'classic' ), 999 );
		remove_action( 'woocommerce_checkout_validate_order_before_payment', array( 'PRA_Purchase', 'store_api' ), 999 );
		remove_action( 'woocommerce_before_pay_action', array( 'PRA_Purchase', 'pay_order' ), 999 );
	}

	/** /?voltera_prism=<state>: reached only after PRISM let the visitor through. */
	public static function answer(): void {
		$state = $_GET['voltera_prism'] ?? ''; // phpcs:ignore WordPress.Security -- checked against an exact pattern.
		if ( ! is_string( $state ) || 1 !== preg_match( '/^[0-9a-f]{64}$/D', $state ) ) return;

		$gate_on = class_exists( 'PRA_Gate', false ) && ! PRA_Gate::instance()->is_inert();
		if ( $gate_on && ! ( function_exists( 'pra_can_view_catalog' ) && pra_can_view_catalog() ) ) return;

		$origin  = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		$expires = time() + self::ANSWER_SECONDS;
		$sig     = self::sign( "voltera-prism|answer|v1|$expires|$state" );
		if ( 0 !== strpos( $origin, 'https://' ) || '' === $sig ) return;

		defined( 'DONOTCACHEPAGE' ) || define( 'DONOTCACHEPAGE', true );
		nocache_headers();
		header( 'Referrer-Policy: no-referrer' );
		wp_redirect( $origin . '/api/prism/return?answer=' . $expires . '.' . $sig, 302, 'Voltera PRISM Access' );
		exit;
	}
}

Voltera_Prism_Access::boot();
