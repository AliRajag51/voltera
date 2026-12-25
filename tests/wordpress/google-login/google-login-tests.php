<?php
/**
 * Tests voltera-commerce/modules/google-login.php on a DISPOSABLE WooCommerce.
 * Never put this on a real site: it deletes users.
 *
 * Copy this file and google-login.php into the test site's wp-content/mu-plugins
 * with three throwaway key files beside them:
 *   openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 30 -subj /CN=test
 *   openssl genrsa -out wrong.pem 2048
 * and open /wp-json/t/v1/run. Everything runs in that one request. Works on
 * MySQL and on WordPress Playground (SQLite, where the lock query is stubbed).
 */
defined( 'ABSPATH' ) || exit;

if ( class_exists( 'NVM_Observation' ) || ! in_array( wp_parse_url( home_url(), PHP_URL_HOST ), array( 'localhost', '127.0.0.1' ), true ) ) return;

// Stand-ins for NVM Headless Core.
final class NVM_Headless_Bridge {
	public static function rest_permission( $r ) {
		return hash_equals( str_repeat( 'k', 40 ), (string) $r->get_header( 'x-nvm-bridge-key' ) ) ? true : new WP_Error( 'nvm_forbidden', 'Invalid bridge key.', array( 'status' => 403 ) );
	}
}
final class NVM_Access_Policy {
	public static function denied( $email = '', $ip = '' ) { return 'blocked@example.com' === strtolower( $email ); }
	public static function user_denied( $id ) { $u = get_userdata( $id ); return $u && self::denied( $u->user_email ); }
}
add_filter( 'pre_wp_mail', '__return_true' );
add_filter( 'pre_http_request', static function () { return new WP_Error( 'off', 'No outside requests in tests.' ); } );
if ( defined( 'DB_ENGINE' ) && 'sqlite' === DB_ENGINE || file_exists( WP_CONTENT_DIR . '/database' ) ) {
	add_filter( 'query', static function ( $q ) { return preg_match( '/^SELECT (GET|RELEASE)_LOCK\(/', $q ) ? "SELECT '1'" : $q; } );
}
// What the live registration hook reads.
add_action( 'woocommerce_created_customer', static function ( $id ) {
	update_user_meta( $id, 't_consent', isset( $_POST['ogoliv_marketing_consent'] ) ? 'yes' : 'no' );
	update_user_meta( $id, 't_sub_at_hook', get_user_meta( $id, Voltera_Google_Login::META, true ) );
} );
require_once __DIR__ . '/google-login.php';

final class Voltera_Google_Login_Tests {
	const CID = '1-test.apps.googleusercontent.com';
	private static $key; private static $out = array(); private static $fails = 0;

	private static function b( $v ) { return rtrim( strtr( base64_encode( $v ), '+/', '-_' ), '=' ); }

	private static function jwt( array $claims = array(), array $head = array(), $key = null ) {
		$claims += array( 'iss' => 'https://accounts.google.com', 'aud' => self::CID, 'azp' => self::CID, 'iat' => time(), 'exp' => time() + 3600, 'sub' => '1001', 'email' => 'new@gmail.com', 'email_verified' => true, 'given_name' => 'Ann', 'family_name' => 'Lee' );
		$body = self::b( wp_json_encode( $head + array( 'alg' => 'RS256', 'kid' => 'kid1' ) ) ) . '.' . self::b( wp_json_encode( $claims ) );
		openssl_sign( $body, $sig, $key ?: self::$key, OPENSSL_ALGO_SHA256 );
		return $body . '.' . self::b( $sig );
	}
	private static function call( $token, array $extra = array(), $key = null ) {
		$_POST = $extra;
		$r = new WP_REST_Request( 'POST', '/nvm/v1/google' );
		$r->set_header( 'X-NVM-Bridge-Key', $key ?: str_repeat( 'k', 40 ) );
		$r->set_body_params( array( 'id_token' => $token ) + $extra );
		return rest_do_request( $r )->get_data();
	}
	private static function is( $name, $got, $want ) {
		$ok = $got === $want;
		if ( ! $ok ) ++self::$fails;
		self::$out[] = ( $ok ? 'ok   ' : 'FAIL ' ) . $name . ( $ok ? '' : ' got ' . wp_json_encode( $got ) . ' want ' . wp_json_encode( $want ) );
	}
	private static function code( $name, $want, $token, array $extra = array(), $key = null ) {
		$d = self::call( $token, $extra, $key );
		self::is( $name, $d['code'] ?? 'ok', $want );
		return $d;
	}
	private static function user( $login, $email, $pass, $role, $sub = '' ) {
		$id = wp_insert_user( array( 'user_login' => $login, 'user_email' => $email, 'user_pass' => $pass, 'role' => $role ) );
		if ( $sub ) update_user_meta( $id, Voltera_Google_Login::META, $sub );
		return $id;
	}

	public static function run() {
		set_time_limit( 300 );
		require_once ABSPATH . 'wp-admin/includes/user.php';
		global $wpdb;
		foreach ( get_users( array( 'exclude' => array( 1 ), 'fields' => 'ID' ) ) as $id ) wp_delete_user( $id );
		$wpdb->query( "DELETE FROM {$wpdb->options} WHERE option_name LIKE '%nvm_al_%'" );
		wp_cache_flush();
		self::$key = file_get_contents( __DIR__ . '/key.pem' );
		$wrong     = file_get_contents( __DIR__ . '/wrong.pem' );
		$cert      = file_get_contents( __DIR__ . '/cert.pem' );
		set_transient( 'voltera_google_certs', array( 'at' => time(), 'certs' => array( 'kid1' => $cert ) ), 3600 );
		update_option( 'woocommerce_enable_myaccount_registration', 'yes' );
		update_option( 'woocommerce_registration_generate_password', 'no' );

		$g = 'nvm_google_invalid';
		self::code( 'wrong bridge key', 'nvm_forbidden', self::jwt(), array(), 'bad' );
		self::code( 'empty token', $g, '' );
		self::code( 'signed by someone else', $g, self::jwt( array(), array(), $wrong ) );
		$p = explode( '.', self::jwt() ); $q = explode( '.', self::jwt( array( 'email' => 'x@gmail.com' ) ) );
		self::code( 'changed after signing', $g, "$p[0].$q[1].$p[2]" );
		self::code( 'signature removed', $g, "$p[0].$p[1]." );
		self::code( 'alg none', $g, self::jwt( array(), array( 'alg' => 'none' ) ) );
		self::code( 'alg HS256', $g, self::jwt( array(), array( 'alg' => 'HS256' ) ) );
		self::code( 'unknown key id', $g, self::jwt( array(), array( 'kid' => 'zzz' ) ) );
		foreach ( array(
			'another app\'s token' => array( 'aud' => '2-x.apps.googleusercontent.com' ), 'aud as a list' => array( 'aud' => array( self::CID ) ),
			'another azp' => array( 'azp' => 'z' ), 'wrong issuer' => array( 'iss' => 'https://evil.test' ), 'expired' => array( 'exp' => time() - 100 ),
			'older than 15 minutes' => array( 'iat' => time() - 1000 ), 'from the future' => array( 'iat' => time() + 500 ),
			'bad sub' => array( 'sub' => '1 OR 1=1' ), 'no sub' => array( 'sub' => null ), 'numeric sub' => array( 'sub' => 1001 ),
		) as $n => $c ) self::code( $n, $g, self::jwt( $c ) );
		self::code( 'unverified email', 'nvm_google_email', self::jwt( array( 'email_verified' => false ) ) );
		self::code( 'lookalike unicode email', 'nvm_google_email', self::jwt( array( 'email' => 'néw@gmail.com' ) ) );
		self::code( 'blocked email', 'nvm_access_denied', self::jwt( array( 'email' => 'blocked@example.com', 'sub' => '9' ) ) );
		self::is( 'none of that made an account', count( get_users( array( 'exclude' => array( 1 ) ) ) ), 0 );

		$r = self::code( 'new customer', 'ok', self::jwt(), array( 'ogoliv_marketing_consent' => '1' ) );
		$u = get_user_by( 'email', 'new@gmail.com' );
		self::is( 'created', $r['created'] ?? null, true );
		self::is( 'session is valid in WordPress', wp_validate_auth_cookie( $r['auth'] ?? '', 'logged_in' ), $u->ID );
		self::is( 'role', array_values( $u->roles ), array( 'customer' ) );
		self::is( 'name', $u->first_name . ' ' . $u->last_name, 'Ann Lee' );
		self::is( 'consent reached the hook', get_user_meta( $u->ID, 't_consent', true ), 'yes' );
		self::is( 'connected before hooks ran', get_user_meta( $u->ID, 't_sub_at_hook', true ), '1001' );
		$r = self::code( 'second time', 'ok', self::jwt() );
		self::is( 'not created again', array( $r['created'], $r['user']['id'] ), array( false, $u->ID ) );
		$r = self::code( 'same Google account, new address', 'ok', self::jwt( array( 'email' => 'renamed@gmail.com' ) ) );
		self::is( 'same customer', $r['user']['id'], $u->ID );
		self::code( 'other Google account, same email', 'nvm_google_use_password', self::jwt( array( 'sub' => '2002' ) ) );
		self::code( 'no consent', 'ok', self::jwt( array( 'sub' => '3', 'email' => 'quiet@gmail.com' ) ) );
		self::is( 'consent no', get_user_meta( get_user_by( 'email', 'quiet@gmail.com' )->ID, 't_consent', true ), 'no' );

		$old = self::user( 'old', 'old@gmail.com', 'right-pass-1', 'customer' );
		$t   = self::jwt( array( 'sub' => '4', 'email' => 'old@gmail.com' ) );
		self::code( 'existing account: asks for the password', 'nvm_google_link_required', $t );
		self::code( 'wrong password', 'nvm_bad_credentials', $t, array( 'password' => 'nope' ) );
		self::is( 'still not connected', get_user_meta( $old, Voltera_Google_Login::META, true ), '' );
		$r = self::code( 'right password', 'ok', $t, array( 'password' => 'right-pass-1' ) );
		self::is( 'same account', $r['user']['id'] ?? 0, $old );
		self::code( 'next time no password', 'ok', $t );
		self::user( 'trap@gmail.com', 'attacker@x.com', 'attacker-1', 'customer' );
		self::user( 'victim', 'trap@gmail.com', 'victim-pass', 'customer' );
		self::code( 'username equal to a victim\'s email', 'nvm_bad_credentials', self::jwt( array( 'sub' => '5', 'email' => 'trap@gmail.com' ) ), array( 'password' => 'attacker-1' ) );
		self::user( 'brute', 'brute@gmail.com', 'p', 'customer' );
		$t = self::jwt( array( 'sub' => '6', 'email' => 'brute@gmail.com' ) );
		for ( $i = 0; $i < 8; $i++ ) self::call( $t, array( 'password' => "x$i" ) );
		self::code( 'guessing stops after 8', 'nvm_throttled', $t, array( 'password' => 'p' ) );

		foreach ( array( 'administrator', 'shop_manager', 'editor' ) as $role ) {
			self::user( $role, "$role@gmail.com", 'staff-pass', $role );
			self::code( "$role, even with the password", 'nvm_google_use_password', self::jwt( array( 'sub' => '7', 'email' => "$role@gmail.com" ) ), array( 'password' => 'staff-pass' ) );
		}
		self::user( 'boss', 'boss@gmail.com', 'p', 'administrator', '8' );
		self::code( 'connected, later made staff', 'nvm_google_use_password', self::jwt( array( 'sub' => '8', 'email' => 'boss@gmail.com' ) ) );
		self::user( 'd1', 'd1@x.com', 'p', 'customer', '77' ); self::user( 'd2', 'd2@x.com', 'p', 'customer', '77' );
		self::code( 'one Google account on two users', 'nvm_google_use_password', self::jwt( array( 'sub' => '77' ) ) );

		update_option( 'woocommerce_enable_myaccount_registration', 'no' );
		self::code( 'registration closed', 'nvm_registration_closed', self::jwt( array( 'sub' => '50', 'email' => 'late@gmail.com' ) ) );
		update_option( 'woocommerce_enable_myaccount_registration', 'yes' );
		delete_transient( 'voltera_google_certs' );
		self::code( 'Google cannot be reached', 'nvm_google_unavailable', self::jwt() );

		foreach ( array( 'off' => array( 'off', self::CID ), 'no client ID' => array( 'on', '' ), 'bad client ID' => array( 'on', 'evil' ) ) as $n => $o ) {
			update_option( 'voltera_google_login', $o[0] ); update_option( 'voltera_google_client_id', $o[1] );
			self::is( "switch: $n", Voltera_Google_Login::enabled(), false );
		}
		update_option( 'voltera_google_login', 'on' ); update_option( 'voltera_google_client_id', self::CID );
		return array( 'woocommerce' => defined( 'WC_VERSION' ) ? WC_VERSION : null, 'checks' => count( self::$out ), 'failed' => self::$fails, 'results' => self::$out );
	}
}
// The route exists only while the module is on, so the switch is set before it is read.
add_action( 'rest_api_init', static function () {
	update_option( 'voltera_google_login', 'on' ); update_option( 'voltera_google_client_id', Voltera_Google_Login_Tests::CID );
}, 1 );
add_action( 'rest_api_init', static function () {
	register_rest_route( 't/v1', '/run', array( 'methods' => 'GET', 'permission_callback' => '__return_true', 'callback' => array( 'Voltera_Google_Login_Tests', 'run' ) ) );
} );
