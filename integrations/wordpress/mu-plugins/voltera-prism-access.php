<?php
/**
 * Plugin Name: Voltera PRISM Access
 * Description: Lets the headless storefront work with PRISM Research Access (Gate).
 * Version: 1.4.1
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
 * 6. PRISM Checkout appears to shoppers by itself once PRISM has approved payments
 *    and direct checkout, and leaves again if PRISM pauses them. Until then it would
 *    hide the whole checkout form behind its own panel, whichever payment method is
 *    wanted. VOLTERA_PRISM_CHECKOUT in wp-config.php overrides: 'off' or 'live'.
 * 7. Payments under way. An emailed payment link needs PRISM first, then returns
 *    to that order. A card payment coming back signed by the payment site, or the
 *    Zelle "I have paid" step of a recent order, is recorded even if the visitor's
 *    PRISM session has ended. The card plugin's own start-checkout request runs
 *    before Gate looks, so it is checked here.
 * 8. PRISM outages. Calls to PRISM get short timeouts and at most one retry; after
 *    two failures in a row they fail at once for a few seconds, then one visitor's
 *    request tries again. Nobody is let in and no order is accepted meanwhile:
 *    shoppers are told it is temporary. Recovery needs no one.
 *
 * Does nothing to visitors while PRISM Gate is off or not installed.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Prism_Access {

	/** What the storefront's server may call. */
	private const SERVER_ROUTES = '#^/(nvm/v1|wc/store/v1|wc/v3)(/|$)|^/wp/v2/(posts|pages)$#';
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
		'/bpp-connector/v1/refresh'         => array( 'POST' ),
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

	/** Remembers which payment page to go back to; "wordpress_" keeps page caches away. */
	private const PAY_COOKIE  = 'wordpress_vs_pay_';
	private const PAY_SECONDS = 3600;
	/** How long after ordering "I have paid" is accepted without a PRISM session. */
	private const CONFIRM_SECONDS = 7200;

	/** Outages (8). Seconds. */
	private const DOWN_KEY       = 'voltera_prism_down';
	private const DOWN_PAUSE     = 15;
	private const FAILURES       = 2;
	private const QUICK_TIMEOUT  = 3; // Yes/no checks; PRISM normally answers in 1.5 s or less.
	private const FORM_TIMEOUT   = 6; // The entrance form and the purchase approval.
	private const DOWN_MESSAGE   = 'Checkout is temporarily unavailable because we can’t confirm your research access right now. You have not been charged. Please try again in a minute.';

	/** This request could not reach PRISM: at all / for a purchase approval. */
	private static $prism_down    = false;
	private static $purchase_down = false;

	private const CHECKOUT_PLUGIN = 'prism-simple-checkout/prism-simple-checkout.php';
	private const CHECKOUT_SYNC   = 'voltera_prism_checkout_sync';
	/** The private test browser; only the cookie's hash is kept. */
	private const TEST_COOKIE = 'wordpress_vs_prism_test';
	private const TEST_HASH   = '7aad71425e2c3febf3360153f04562c5ed986b1aef7855314a7b97c8e01672f9';

	public static function boot(): void {
		add_filter( 'option_active_plugins', array( self::class, 'hold_back_checkout' ) );
		add_filter( 'cron_schedules', array( self::class, 'five_minutes' ) );
		add_action( 'init', array( self::class, 'schedule_checkout_sync' ) );
		add_action( self::CHECKOUT_SYNC, array( self::class, 'sync_checkout' ) );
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
		add_action( 'wp', array( self::class, 'let_entrance_lead_to_www' ), -1200 );
		add_action( 'wp_loaded', array( self::class, 'guard_card_start' ), 0 );
		add_action( 'wp', array( self::class, 'let_card_return_through' ), -1200 );
		add_action( 'wp', array( self::class, 'verify_before_paying' ), -998 );
		add_action( 'wp', array( self::class, 'resume_paying' ), -900 );
		add_filter( 'pre_http_request', array( self::class, 'call_prism' ), 5, 3 );
		add_action( 'init', array( self::class, 'explain_checkout_outage' ), 98 ); // Gate refuses at 99.
		add_action( 'woocommerce_after_checkout_validation', array( self::class, 'explain_refused_order' ), 1000, 2 );
		add_action( 'woocommerce_checkout_validate_order_before_payment', array( self::class, 'explain_refused_order' ), 1000, 2 );
		add_action( 'woocommerce_before_pay_action', array( self::class, 'explain_refused_payment' ), 1000 );
	}

	private static function sign( string $message ): string {
		$secret = class_exists( 'NVM_Headless_Bridge' ) ? (string) NVM_Headless_Bridge::secret() : '';
		return strlen( $secret ) < 32 ? '' : hash_hmac( 'sha256', $message, $secret );
	}

	private static function gate_on(): bool {
		return class_exists( 'PRA_Gate', false ) && ! PRA_Gate::instance()->is_inert();
	}

	private static function admitted(): bool {
		return function_exists( 'pra_can_view_catalog' ) && pra_can_view_catalog();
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
			// A price partner's own WooCommerce API key (role price_reader): read only.
			if ( 'GET' === $request->get_method() && 1 === preg_match( '#^/wc/v3/(products|coupons)(/|$)#', $request->get_route() ) && current_user_can( 'read_private_products' ) ) return true;
			return 1 === preg_match( self::SERVER_ROUTES, $request->get_route() ) && self::from_storefront() ? true : $allowed;
		}
		// phpcs:disable WordPress.Security.NonceVerification, WordPress.Security.ValidatedSanitizedInput -- only matched against fixed lists.
		// WooCommerce calls its own requests ajax too. Never admin-ajax.php, which would run another action.
		if ( in_array( $context, array( 'ajax', 'wc-ajax' ), true ) && ! is_admin() && 'wc_zelle_confirm_order' === ( $_GET['wc-ajax'] ?? '' ) ) {
			return self::is_recent_zelle_order( $_POST['order_id'] ?? '', $_POST['order_key'] ?? '' ) ? true : $allowed;
		}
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

	/** The order was placed (and checked by PRISM) a short while ago, and the browser holds its key. */
	private static function is_recent_zelle_order( $id, $key ): bool {
		if ( ! is_string( $id ) || ! ctype_digit( $id ) || ! is_string( $key ) || '' === $key || ! function_exists( 'wc_get_order' ) ) return false;
		$order = wc_get_order( (int) $id );
		return $order instanceof WC_Order && $order->key_is_valid( wp_unslash( $key ) ) && 'zelle' === $order->get_payment_method()
			&& $order->get_date_created() && time() - $order->get_date_created()->getTimestamp() < self::CONFIRM_SECONDS;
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
		if ( self::checkout_ready() ) return $plugins;
		if ( is_admin() || wp_doing_cron() || ( defined( 'WP_CLI' ) && WP_CLI ) || self::is_rest() || self::is_test_browser() ) return $plugins;
		return array_values( array_diff( $plugins, array( self::CHECKOUT_PLUGIN ) ) );
	}

	/**
	 * PRISM's own last answer: payments approved, in direct mode. Also needs Gate,
	 * without which PRISM Checkout falls back to the panel that hides the form.
	 */
	private static function checkout_ready(): bool {
		$switch = defined( 'VOLTERA_PRISM_CHECKOUT' ) ? VOLTERA_PRISM_CHECKOUT : '';
		if ( 'off' === $switch || ( defined( 'PRA_KILL_SWITCH' ) && PRA_KILL_SWITCH ) ) return false;
		if ( 'live' === $switch ) return true;
		$status = get_option( 'psc_connection_status' );
		$mode   = get_option( 'psc_checkout_mode_cache' );
		return is_array( $status ) && true === ( $status['ok'] ?? null ) && in_array( $status['state'] ?? '', array( 'ready', 'ready_card_only' ), true )
			&& is_array( $mode ) && 'direct' === ( $mode['mode'] ?? '' );
	}

	public static function five_minutes( $schedules ) {
		$schedules['voltera_five_minutes'] = array( 'interval' => 300, 'display' => 'Every five minutes' );
		return $schedules;
	}

	public static function schedule_checkout_sync(): void {
		if ( ! wp_next_scheduled( self::CHECKOUT_SYNC ) ) wp_schedule_event( time() + 60, 'voltera_five_minutes', self::CHECKOUT_SYNC );
	}

	/** Asks PRISM for its current answer; PRISM Checkout saves it. Shoppers' pages do not load that plugin before approval, so they cannot. */
	public static function sync_checkout(): void {
		$direct = 'PrismSimpleCheckout\\Direct_Checkout';
		if ( class_exists( $direct ) ) $direct::hub_mode();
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

		$gate_on = self::gate_on();
		if ( $gate_on && ! self::admitted() ) return;

		$origin  = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		$expires = time() + self::ANSWER_SECONDS;
		// With PRISM switched off nobody was verified: say so, and www asks its own 21+ question.
		$kind = $gate_on ? 'answer' : 'answer-off';
		$sig  = self::sign( "voltera-prism|$kind|v1|$expires|$state" );
		if ( 0 !== strpos( $origin, 'https://' ) || '' === $sig ) return;

		defined( 'DONOTCACHEPAGE' ) || define( 'DONOTCACHEPAGE', true );
		nocache_headers();
		header( 'Referrer-Policy: no-referrer' );
		wp_redirect( $origin . '/api/prism/return?answer=' . $expires . '.' . $sig, 302, 'Voltera PRISM Access' );
		exit;
	}

	/**
	 * Browsers apply the entrance page's form-action rule to every redirect that
	 * follows "Enter Now". PRISM lists only its own address there, so an admitted
	 * visitor was never let through to www. Adds that one address, nothing else.
	 */
	public static function let_entrance_lead_to_www(): void {
		if ( ! self::gate_on() ) return;
		$origin = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		if ( 1 !== preg_match( '#^https://[a-z0-9.-]+$#D', $origin ) ) return;
		header_register_callback( static function () use ( $origin ) {
			foreach ( headers_list() as $line ) {
				if ( 0 !== stripos( $line, 'Content-Security-Policy:' ) || false !== strpos( $line, $origin ) ) continue;
				$fixed = preg_replace( "/form-action 'self'/", "form-action 'self' " . $origin, $line, 1, $count );
				if ( 1 === $count ) header( $fixed, true );
			}
		} );
	}

	/* Payments under way (7). */

	/**
	 * The card plugin starts a payment from any page that posts maef_start_checkout,
	 * at wp_loaded, before Gate decides. Hold it to PRISM's own purchase check.
	 */
	public static function guard_card_start(): void {
		if ( empty( $_POST['maef_start_checkout'] ) || ! self::gate_on() ) return; // phpcs:ignore WordPress.Security.NonceVerification
		if ( class_exists( 'PRA_Purchase', false ) && null === PRA_Purchase::refusal( 'US' ) ) return;
		nocache_headers();
		wp_safe_redirect( wc_get_checkout_url(), 303, 'Voltera PRISM Access' ); // Shows PRISM's entrance.
		exit;
	}

	/**
	 * The customer comes back from the card payment site with a signed result, valid
	 * for 15 minutes; the card plugin records the order from it and always redirects.
	 * PRISM's entrance in between could lose a paid order, so Gate stands aside for
	 * this one request, and only when the signature is genuine.
	 */
	public static function let_card_return_through(): void {
		if ( ! self::gate_on() || ! self::is_signed_card_return() ) return;
		$gate = PRA_Gate::instance();
		remove_action( 'wp', array( 'PRA_Edge_Content', 'maybe_emit_route_status' ), -1150 );
		remove_action( 'wp', array( $gate, 'enforce' ), -1000 );
	}

	private static function is_signed_card_return(): bool {
		// phpcs:disable WordPress.Security -- the signature is the check, as in the card plugin.
		$data = $_GET['maef_complete'] ?? '';
		$sig  = $_GET['sig'] ?? '';
		// phpcs:enable
		if ( ! is_string( $data ) || ! is_string( $sig ) || '' === $data || 1 !== preg_match( '/^[0-9a-f]{64}$/D', $sig ) ) return false;
		$plugin = $GLOBALS['maef_child_instance'] ?? null;
		if ( ! is_object( $plugin ) || false === has_action( 'template_redirect', array( $plugin, 'maybe_handle_parent_return' ) ) ) return false;

		$json     = (string) base64_decode( urldecode( $data ) ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions -- read as the card plugin reads it.
		$settings = (array) get_option( 'maef_child_settings', array() );
		$secrets  = array( (string) ( $settings['parent_secret'] ?? '' ) );
		foreach ( explode( "\n", (string) ( $settings['parent_urls'] ?? $settings['parent_url'] ?? '' ) ) as $line ) {
			$secrets[] = explode( '|', trim( $line ), 2 )[1] ?? '';
		}
		foreach ( $secrets as $secret ) {
			$secret = (string) preg_replace( '/\s+/', '', $secret );
			if ( '' !== $secret && hash_equals( hash_hmac( 'sha256', $json, $secret ), $sig ) ) return true;
		}
		return false;
	}

	/**
	 * Gate opens an order's payment page to anyone with its key, then refuses the
	 * payment. Ask for PRISM first instead. The order key stays in this browser's
	 * cookie, so it is never part of the address PRISM is given.
	 */
	public static function verify_before_paying(): void {
		$id = absint( get_query_var( 'order-pay' ) );
		if ( ! $id || ! self::gate_on() || self::admitted() ) return;
		$query = self::payment_query( $id, (string) wp_unslash( $_SERVER['QUERY_STRING'] ?? '' ) ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- the key in it is checked.
		if ( '' === $query ) return;
		self::pay_cookie( $id, $query, time() + self::PAY_SECONDS );
		nocache_headers();
		wp_safe_redirect( home_url( '/?voltera_pay=' . $id ), 303, 'Voltera PRISM Access' );
		exit;
	}

	/** /?voltera_pay=<order>: reached only after PRISM let the visitor through. */
	public static function resume_paying(): void {
		$id = $_GET['voltera_pay'] ?? ''; // phpcs:ignore WordPress.Security -- digits only.
		if ( ! is_string( $id ) || 1 !== preg_match( '/^[1-9][0-9]{0,17}$/D', $id ) ) return;
		if ( self::gate_on() && ! self::admitted() ) return;
		$id    = (int) $id;
		$held  = $_COOKIE[ self::PAY_COOKIE . $id ] ?? ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- the key in it is checked.
		$query = self::payment_query( $id, is_string( $held ) ? wp_unslash( $held ) : '' );
		self::pay_cookie( $id, '', time() - 3600 );
		nocache_headers();
		if ( '' !== $query ) {
			wp_safe_redirect( wc_get_endpoint_url( 'order-pay', $id, wc_get_checkout_url() ) . '?' . $query, 303, 'Voltera PRISM Access' );
			exit;
		}
		$origin = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		wp_redirect( 0 === strpos( $origin, 'https://' ) ? $origin . '/account/orders' : home_url( '/' ), 302, 'Voltera PRISM Access' );
		exit;
	}

	/** The query string, if it holds the key of an order still to be paid; otherwise ''. */
	private static function payment_query( int $id, string $query ): string {
		parse_str( $query, $args );
		$key   = $args['key'] ?? '';
		$order = is_string( $key ) && '' !== $key && function_exists( 'wc_get_order' ) ? wc_get_order( $id ) : null;
		if ( ! $order instanceof WC_Order || ! $order->key_is_valid( $key ) || ! $order->needs_payment() ) return '';
		return strlen( $query ) <= 1500 ? $query : 'pay_for_order=true&key=' . rawurlencode( $key );
	}

	private static function pay_cookie( int $id, string $value, int $expires ): void {
		setcookie( self::PAY_COOKIE . $id, $value, array( 'expires' => $expires, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax' ) );
	}

	/* PRISM outages (8). */

	/** Makes Gate's visitor-facing calls to PRISM itself, so that an outage cannot tie up the server. */
	public static function call_prism( $done, $args, $url ) {
		static $calling = false;
		if ( $calling || false !== $done || ! self::gate_on() ) return $done;
		if ( is_admin() || wp_doing_cron() || ( defined( 'WP_CLI' ) && WP_CLI ) ) return $done;
		$base = rtrim( (string) get_option( 'pra_service_url' ), '/' );
		if ( '' === $base || 0 !== strpos( (string) $url, $base . '/research-access/v1/' ) ) return $done;
		$call  = substr( (string) $url, strlen( $base . '/research-access/v1/' ) );
		$quick = in_array( $call, array( 'decision', 'status', 'site/route-check', 'site/edge-content' ), true );
		if ( ! $quick && ! in_array( $call, array( 'purchase', 'browser', 'exchange', 'resume' ), true ) ) return $done;

		$state = get_transient( self::DOWN_KEY );
		$state = is_array( $state ) && is_int( $state['failures'] ?? null ) && is_int( $state['until'] ?? null ) ? $state : array( 'failures' => 0, 'until' => 0 );
		if ( $state['until'] > time() ) return self::prism_failed( $call );

		$args['timeout'] = $quick ? self::QUICK_TIMEOUT : self::FORM_TIMEOUT;
		// After a pause this request is the one that tries; the others keep failing at once.
		if ( $state['until'] ) self::remember_outage( $state['failures'], time() + $args['timeout'] + 2 );

		$calling = true;
		$started = microtime( true );
		$answer  = wp_remote_request( $url, $args );
		// One more try, only for a check that is safe to repeat and that failed quickly.
		if ( self::is_failure( $answer ) && ! $state['until'] && ( $quick || 'purchase' === $call ) && microtime( true ) - $started < 1 ) {
			usleep( 150000 );
			$answer = wp_remote_request( $url, $args );
		}
		$calling = false;

		if ( ! self::is_failure( $answer ) ) {
			if ( $state['failures'] ) delete_transient( self::DOWN_KEY );
			return $answer;
		}
		$failures = $state['failures'] + 1;
		self::remember_outage( $failures, $failures >= self::FAILURES ? time() + self::DOWN_PAUSE : 0 );
		return self::prism_failed( $call );
	}

	private static function is_failure( $answer ): bool {
		return is_wp_error( $answer ) || (int) wp_remote_retrieve_response_code( $answer ) >= 500;
	}

	private static function remember_outage( int $failures, int $until ): void {
		set_transient( self::DOWN_KEY, array( 'failures' => $failures, 'until' => $until ), 2 * MINUTE_IN_SECONDS );
	}

	/** Gate treats this as "no answer", which it never takes for a yes. */
	private static function prism_failed( string $call ): WP_Error {
		self::$prism_down = true;
		if ( 'purchase' === $call ) self::$purchase_down = true;
		return new WP_Error( 'voltera_prism_down', 'PRISM is not answering.' );
	}

	/** A shopper already at checkout would otherwise get WooCommerce's bare "error processing your order". */
	public static function explain_checkout_outage(): void {
		// phpcs:ignore WordPress.Security -- matched against a fixed list.
		if ( ! in_array( $_GET['wc-ajax'] ?? '', array( 'checkout', 'update_order_review' ), true ) || ! self::gate_on() ) return;
		if ( ! class_exists( 'PRA_Session', false ) || null === PRA_Session::token() || self::admitted() || ! self::$prism_down ) return;
		nocache_headers();
		wp_send_json( array(
			'result'   => 'failure',
			'messages' => '<ul class="woocommerce-error" role="alert"><li>' . esc_html( self::DOWN_MESSAGE ) . '</li></ul>',
			'refresh'  => false,
			'reload'   => false,
		) );
	}

	/** The order stays refused; only Gate's words about shipping are replaced. */
	public static function explain_refused_order( $order_or_data, $errors ): void {
		if ( ! self::$purchase_down || ! $errors instanceof WP_Error || ! in_array( 'pra_purchase_unavailable', $errors->get_error_codes(), true ) ) return;
		$errors->remove( 'pra_purchase_unavailable' );
		$errors->add( 'voltera_prism_down', self::DOWN_MESSAGE );
	}

	/** The same for an existing order's payment page, where Gate has just added its notice. */
	public static function explain_refused_payment(): void {
		if ( ! self::$purchase_down ) return;
		$notices = wc_get_notices();
		if ( empty( $notices['error'] ) ) return;
		array_pop( $notices['error'] );
		wc_set_notices( $notices );
		wc_add_notice( self::DOWN_MESSAGE, 'error' );
	}
}

Voltera_Prism_Access::boot();
