<?php
/**
 * "Continue with Google" for the headless storefront.
 *
 * The storefront runs the Google sign-in and passes Google's signed ID token
 * to POST /wp-json/nvm/v1/google (same bridge key as every other route). This
 * module does not take the storefront's word for who the customer is: it checks
 * the token itself (Google's signature, this store's client ID, age, verified
 * email) and only then finds or creates the account and issues a session.
 *
 * Rules:
 *  - An account is recognised by Google's permanent account ID, never by email.
 *  - An existing account with the same email is NOT signed in automatically:
 *    emails are not verified at registration here, so somebody else could have
 *    created it. Its password is asked for once, then the two are connected.
 *  - Only plain customers. Staff, and anyone with a two-factor code or passkey,
 *    must use their password, so Google can never bypass that check.
 *  - New customers are created exactly as in the bridge's /register, so the
 *    welcome email, credit, CRM and marketing consent hooks all run.
 *
 * Off by default (Settings > Google login). Emergency off, without the admin:
 * define( 'VOLTERA_GOOGLE_LOGIN', false ); in wp-config.php.
 * Loaded by voltera-commerce.php:
 *   if (is_readable(__DIR__ . '/modules/google-login.php')) {
 *       require_once __DIR__ . '/modules/google-login.php';
 *   }
 * Rollback: switch off, or delete this file. Accounts made with Google stay
 * ordinary customers, who can set a password with "Forgot password".
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Google_Login {

	const OPTION        = 'voltera_google_login';
	const CLIENT_OPTION = 'voltera_google_client_id';
	/** User meta: Google's permanent ID ("sub") for the connected account. */
	const META          = '_voltera_google_sub';
	const CERTS_URL     = 'https://www.googleapis.com/oauth2/v1/certs';
	const CERTS_CACHE   = 'voltera_google_certs';
	const ISSUERS       = array( 'https://accounts.google.com', 'accounts.google.com' );
	const ROLES         = array( 'customer', 'subscriber' );
	/** A token must have been issued this recently (seconds), and allowed clock drift. */
	const MAX_AGE       = 900;
	const LEEWAY        = 60;
	const CLIENT_FORMAT = '/\A[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com\z/';
	const LOG_SOURCE    = 'voltera-google-login';

	public static function boot(): void {
		add_action( 'rest_api_init', array( self::class, 'register_route' ) );
		add_action( 'admin_menu', array( self::class, 'menu' ) );
		add_action( 'admin_post_' . self::OPTION, array( self::class, 'save' ) );
	}

	/* ---------------------------------------------------------------- switch */

	private static function killed(): bool {
		return defined( 'VOLTERA_GOOGLE_LOGIN' ) && ! VOLTERA_GOOGLE_LOGIN;
	}

	private static function client_id(): string {
		$id = (string) get_option( self::CLIENT_OPTION, '' );
		return preg_match( self::CLIENT_FORMAT, $id ) ? $id : '';
	}

	public static function enabled(): bool {
		return ! self::killed() && 'on' === get_option( self::OPTION, 'off' ) && '' !== self::client_id();
	}

	/* ----------------------------------------------------------------- route */

	public static function register_route(): void {
		if ( ! self::enabled() ) return;
		if ( ! class_exists( 'NVM_Headless_Bridge' ) || ! class_exists( 'NVM_Access_Policy' ) ) return;
		register_rest_route( 'nvm/v1', '/google', array(
			'methods'             => 'POST',
			'callback'            => array( self::class, 'handle' ),
			'permission_callback' => array( 'NVM_Headless_Bridge', 'rest_permission' ),
		) );
	}

	public static function handle( WP_REST_Request $request ) {
		try {
			return self::sign_in( $request );
		} catch ( \Throwable $error ) {
			self::log( 'Failed: ' . get_class( $error ) . ' at line ' . $error->getLine() );
			return self::error( 'nvm_google_unavailable', 'Google sign-in is temporarily unavailable.', 503 );
		}
	}

	private static function sign_in( WP_REST_Request $request ) {
		$claims = self::verify( (string) $request->get_param( 'id_token' ) );
		if ( is_wp_error( $claims ) ) return $claims;

		$sub        = $claims['sub'];
		$email      = $claims['email'];
		$cart_token = (string) $request->get_param( 'cart_token' );

		if ( NVM_Access_Policy::denied( $email ) ) {
			return self::error( 'nvm_access_denied', 'This account cannot sign in here.', 403 );
		}

		// One request at a time per Google account, so a double click cannot create two.
		global $wpdb;
		$lock = 'voltera_g_' . substr( hash( 'sha256', $wpdb->prefix . $sub ), 0, 40 );
		if ( '1' !== (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, 10)', $lock ) ) ) {
			return self::error( 'nvm_google_unavailable', 'Please try again in a moment.', 503 );
		}
		try {
			return self::resolve( $request, $claims, $sub, $email, $cart_token );
		} finally {
			$wpdb->query( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $lock ) );
		}
	}

	private static function resolve( WP_REST_Request $request, array $claims, string $sub, string $email, string $cart_token ) {
		// 1. Already connected.
		$linked = self::users_by_sub( $sub );
		if ( count( $linked ) > 1 ) {
			self::log( 'One Google account is connected to several users: ' . implode( ', ', $linked ) );
			return self::use_password();
		}
		if ( $linked ) {
			$user = get_userdata( $linked[0] );
			if ( ! $user || ! self::allowed( $user ) ) return self::use_password();
			return self::session( $user->ID, $cart_token, false );
		}

		// 2. The email already has an account: its password is needed once.
		$user = get_user_by( 'email', $email );
		if ( $user ) {
			if ( ! self::allowed( $user ) || '' !== (string) get_user_meta( $user->ID, self::META, true ) ) {
				return self::use_password();
			}
			$password = (string) $request->get_param( 'password' );
			if ( '' === $password ) {
				return self::error( 'nvm_google_link_required', 'Enter your password once to connect Google.', 409 );
			}
			if ( self::attempt_limited( $email ) ) {
				return self::error( 'nvm_throttled', 'Too many attempts. Wait a few minutes and try again.', 429 );
			}
			// The full WordPress check, with Wordfence and every other login rule.
			$checked = wp_authenticate( $email, $password );
			if ( is_wp_error( $checked ) || (int) $checked->ID !== (int) $user->ID ) {
				return self::error( 'nvm_bad_credentials', 'That password is not correct.', 401 );
			}
			update_user_meta( $user->ID, self::META, $sub );
			self::log( 'Connected Google to user ' . $user->ID, 'info' );
			return self::session( $user->ID, $cart_token, false );
		}

		// 3. A new customer.
		if ( 'yes' !== get_option( 'woocommerce_enable_myaccount_registration' ) ) {
			return self::error( 'nvm_registration_closed', 'Account registration is not open.', 403 );
		}
		// The connection is saved with the account itself, before any hook runs.
		$user_id = wc_create_new_customer( $email, '', wp_generate_password( 40, true, true ), array(
			'first_name' => $claims['first'],
			'last_name'  => $claims['last'],
			'meta_input' => array( self::META => $sub ),
		) );
		if ( is_wp_error( $user_id ) ) {
			self::log( 'Account not created: ' . $user_id->get_error_code() );
			return self::error( 'nvm_register_failed', 'Your account could not be created. Please register with your email instead.', 400 );
		}
		return self::session( (int) $user_id, $cart_token, true );
	}

	/* ----------------------------------------------------------------- users */

	/** @return int[] */
	private static function users_by_sub( string $sub ): array {
		global $wpdb;
		$ids = $wpdb->get_col( $wpdb->prepare(
			"SELECT DISTINCT user_id FROM {$wpdb->usermeta} WHERE meta_key = %s AND meta_value = %s LIMIT 2",
			self::META,
			$sub
		) );
		// A failed read must not look like "no such account".
		if ( '' !== $wpdb->last_error ) throw new RuntimeException( 'lookup_failed' );
		return array_map( 'intval', $ids );
	}

	/** Plain customers only: no staff, nobody with a second factor, nobody blocked. */
	private static function allowed( WP_User $user ): bool {
		$roles = array_values( (array) $user->roles );
		if ( ! $roles || array_diff( $roles, self::ROLES ) ) return false;
		if ( is_super_admin( $user->ID ) && is_multisite() ) return false;
		foreach ( array( 'manage_options', 'manage_woocommerce', 'edit_posts', 'edit_users' ) as $cap ) {
			if ( user_can( $user, $cap ) ) return false;
		}
		if ( NVM_Access_Policy::user_denied( $user->ID ) ) return false;
		if ( class_exists( '\WordfenceLS\Controller_Users' ) ) {
			$wordfence = \WordfenceLS\Controller_Users::shared();
			if ( $wordfence->has_2fa_active( $user ) ) return false;
			if ( method_exists( $wordfence, 'has_passkey_active' ) && $wordfence->has_passkey_active( $user ) ) return false;
		}
		return true;
	}

	/** The bridge's own sign-in counter (rest_signin), so this is no extra set of guesses. */
	private static function attempt_limited( string $email ): bool {
		$key   = 'nvm_al_signin_' . md5( strtolower( $email ) );
		$count = (int) get_transient( $key );
		if ( $count >= 8 ) return true;
		set_transient( $key, $count + 1, 15 * MINUTE_IN_SECONDS );
		return false;
	}

	/** The same session the bridge issues after a password sign-in (issue_session). */
	private static function session( int $user_id, string $cart_token, bool $created ) {
		$expiration = time() + (int) apply_filters( 'auth_cookie_expiration', 14 * DAY_IN_SECONDS, $user_id, false );
		$token      = WP_Session_Tokens::get_instance( $user_id )->create( $expiration );
		$user       = get_userdata( $user_id );
		$out        = array(
			'auth'    => wp_generate_auth_cookie( $user_id, $expiration, 'logged_in', $token ),
			'expires' => $expiration,
			'created' => $created,
			'user'    => array(
				'id'           => $user_id,
				'email'        => $user->user_email,
				'display_name' => $user->display_name,
				'first_name'   => get_user_meta( $user_id, 'first_name', true ),
				'last_name'    => get_user_meta( $user_id, 'last_name', true ),
			),
		);

		$cart_token = trim( $cart_token );
		$utils      = '\Automattic\WooCommerce\StoreApi\Utilities\CartTokenUtils';
		if ( class_exists( 'NVM_Cart_Persistence' ) && class_exists( $utils )
			&& ( '' === $cart_token || $utils::validate_cart_token( $cart_token ) ) ) {
			$out['cart_token'] = NVM_Cart_Persistence::attach( $user_id, $cart_token );
		}
		return rest_ensure_response( $out );
	}

	/* ----------------------------------------------------------------- token */

	/** Google's ID token, fully checked. @return array{sub:string,email:string,first:string,last:string}|WP_Error */
	private static function verify( string $jwt ) {
		$invalid = self::error( 'nvm_google_invalid', 'That Google sign-in has expired. Please try again.', 401 );
		if ( strlen( $jwt ) > 4096 || ! preg_match( '/\A[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\z/', $jwt ) ) return $invalid;

		list( $head64, $body64, $sig64 ) = explode( '.', $jwt );
		$head = json_decode( self::base64url( $head64 ), true );
		if ( ! is_array( $head ) || 'RS256' !== ( $head['alg'] ?? '' ) || ! is_string( $head['kid'] ?? null ) ) return $invalid;

		$cert = self::cert( $head['kid'] );
		if ( null === $cert ) return self::error( 'nvm_google_unavailable', 'Google sign-in is temporarily unavailable.', 503 );
		if ( '' === $cert ) return $invalid;
		$key = openssl_pkey_get_public( $cert );
		if ( ! $key || 1 !== openssl_verify( $head64 . '.' . $body64, self::base64url( $sig64 ), $key, OPENSSL_ALGO_SHA256 ) ) return $invalid;

		$c      = json_decode( self::base64url( $body64 ), true );
		$now    = time();
		$client = self::client_id();
		if ( ! is_array( $c )
			|| ! in_array( $c['iss'] ?? '', self::ISSUERS, true )
			|| '' === $client || ( $c['aud'] ?? '' ) !== $client
			|| ( isset( $c['azp'] ) && $c['azp'] !== $client )
			|| ! is_int( $c['exp'] ?? null ) || $c['exp'] < $now - self::LEEWAY
			|| ! is_int( $c['iat'] ?? null ) || $c['iat'] > $now + self::LEEWAY || $c['iat'] < $now - self::MAX_AGE
			|| ! is_string( $c['sub'] ?? null ) || ! preg_match( '/\A[0-9]{1,64}\z/', $c['sub'] ) ) return $invalid;

		// The address must be exactly what Google sent: a "cleaned" one could be someone else's.
		$email = is_string( $c['email'] ?? null ) ? $c['email'] : '';
		if ( true !== ( $c['email_verified'] ?? null ) || ! is_email( $email ) || sanitize_email( $email ) !== $email ) {
			return self::error( 'nvm_google_email', 'Your Google account has no verified email address.', 403 );
		}

		return array(
			'sub'   => $c['sub'],
			'email' => $email,
			'first' => self::name( $c['given_name'] ?? '' ),
			'last'  => self::name( $c['family_name'] ?? '' ),
		);
	}

	private static function base64url( string $value ): string {
		return (string) base64_decode( strtr( $value, '-_', '+/' ) . str_repeat( '=', ( 4 - strlen( $value ) % 4 ) % 4 ), true );
	}

	private static function name( $value ): string {
		return is_string( $value ) ? mb_substr( sanitize_text_field( $value ), 0, 80 ) : '';
	}

	/** Google's certificate for a key ID; '' if Google has no such key, null if Google cannot be asked. */
	private static function cert( string $kid ): ?string {
		$cached = get_transient( self::CERTS_CACHE );
		if ( is_array( $cached ) && isset( $cached['certs'][ $kid ] ) ) return $cached['certs'][ $kid ];
		// Google changes its keys now and then. Made-up key IDs may not cause a fetch each.
		if ( is_array( $cached ) && time() - (int) $cached['at'] < 60 ) return '';

		$response = wp_safe_remote_get( self::CERTS_URL, array( 'timeout' => 6, 'redirection' => 0 ) );
		if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) return null;
		$certs = json_decode( wp_remote_retrieve_body( $response ), true );
		if ( ! is_array( $certs ) || ! $certs || array_filter( $certs, static function ( $cert ) { return ! is_string( $cert ); } ) ) return null;

		$ttl = preg_match( '/max-age=(\d+)/', (string) wp_remote_retrieve_header( $response, 'cache-control' ), $m ) ? (int) $m[1] : 3600;
		set_transient( self::CERTS_CACHE, array( 'at' => time(), 'certs' => $certs ), max( 300, min( DAY_IN_SECONDS, $ttl ) ) );
		return $certs[ $kid ] ?? '';
	}

	/* --------------------------------------------------------------- answers */

	private static function error( string $code, string $message, int $status ): WP_Error {
		return new WP_Error( $code, $message, array( 'status' => $status ) );
	}

	private static function use_password(): WP_Error {
		return self::error( 'nvm_google_use_password', 'Please sign in to this account with your email and password.', 403 );
	}

	/** Never an email, a name or a token. */
	private static function log( string $message, string $level = 'warning' ): void {
		if ( function_exists( 'wc_get_logger' ) ) {
			wc_get_logger()->log( $level, $message, array( 'source' => self::LOG_SOURCE ) );
		}
	}

	/* ----------------------------------------------------------------- admin */

	public static function menu(): void {
		add_options_page( 'Google login', 'Google login', 'manage_options', 'voltera-google-login', array( self::class, 'page' ) );
	}

	public static function page(): void {
		if ( ! current_user_can( 'manage_options' ) ) return;
		$on = 'on' === get_option( self::OPTION, 'off' );
		echo '<div class="wrap"><h1>Google login</h1>';
		echo '<p>Lets customers of the storefront continue with Google. Staff accounts always use their password.</p>';
		if ( self::killed() ) echo '<p><strong>Turned off in wp-config.php (VOLTERA_GOOGLE_LOGIN).</strong></p>';
		echo '<p>Status: <strong>' . ( self::enabled() ? 'On' : 'Off' ) . '</strong></p>';
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::OPTION ) . '">';
		wp_nonce_field( self::OPTION );
		echo '<p><label>Google client ID (the same one as on the storefront)<br><input type="text" class="large-text code" name="client_id" value="' . esc_attr( (string) get_option( self::CLIENT_OPTION, '' ) ) . '" placeholder="1234567890-abc.apps.googleusercontent.com"></label></p>';
		echo '<p><label><input type="checkbox" name="enabled" value="1"' . checked( $on, true, false ) . '> Allow Google login</label></p>';
		submit_button( 'Save' );
		echo '</form></div>';
	}

	public static function save(): void {
		if ( ! current_user_can( 'manage_options' ) ) wp_die( 'Not allowed.' );
		check_admin_referer( self::OPTION );
		$client = isset( $_POST['client_id'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['client_id'] ) ) ) : '';
		if ( '' !== $client && ! preg_match( self::CLIENT_FORMAT, $client ) ) {
			wp_die( 'That is not a Google client ID. Nothing was saved.', '', array( 'back_link' => true ) );
		}
		update_option( self::CLIENT_OPTION, $client, false );
		update_option( self::OPTION, empty( $_POST['enabled'] ) ? 'off' : 'on', false );
		wp_safe_redirect( admin_url( 'options-general.php?page=voltera-google-login' ) );
		exit;
	}
}

Voltera_Google_Login::boot();
