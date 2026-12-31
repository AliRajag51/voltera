<?php
/**
 * Plugin Name: Voltera Sciences Speed
 * Description: Keeps the storefront's product lists ready, and stops an update check that ran on every request.
 * Version: 1.0.0
 *
 * 1. www reads the whole product list several times at once whenever its own
 *    copy runs out. Building it takes seconds, so those requests slowed each other
 *    and everything else down. It is now built once and shared. Any product
 *    change drops it at once. Access is checked before this runs, every time.
 * 2. Pay by Bank asks its maker's server for its newest version whenever it
 *    loads, which is every request. That now happens in wp-admin only.
 *
 * To undo: delete this file. Nothing is stored in the database.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Speed {
	private const GROUP  = 'voltera_lists';
	private const ROUTES = array( '/wc/v3/products', '/wc/v3/variations', '/wc/store/v1/products' );
	/** Older than this, one request rebuilds the list while the others get the last one. */
	private const FRESH = 300;
	private const KEEP  = 900;
	/** Longest that one request may hold the others back. */
	private const LOCK = 20;
	private const WAIT = 8;
	/** Product details that change without changing any list. */
	private const QUIET_META = array( '_edit_lock', '_edit_last', 'total_sales' );

	private static $changed = false;

	public static function boot(): void {
		add_filter( 'pre_http_request', array( self::class, 'skip_version_check' ), 5, 3 );
		if ( ! wp_using_ext_object_cache() ) return;
		// Runs after WordPress has checked who is asking.
		add_filter( 'rest_dispatch_request', array( self::class, 'answer' ), 10, 4 );
		add_action( 'clean_post_cache', array( self::class, 'post_changed' ), 10, 2 );
		foreach ( array( 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ) as $hook ) {
			add_action( $hook, array( self::class, 'meta_changed' ), 10, 3 );
		}
		foreach ( array( 'woocommerce_product_set_stock', 'woocommerce_variation_set_stock', 'woocommerce_product_set_stock_status', 'woocommerce_variation_set_stock_status', 'woocommerce_delete_product_transients', 'edited_product_cat', 'edited_product_tag', 'delete_product_cat' ) as $hook ) {
			add_action( $hook, array( self::class, 'drop' ) );
		}
	}

	public static function skip_version_check( $done, $args, $url ) {
		if ( false !== $done || is_admin() || ! is_string( $url ) ) return $done;
		if ( 0 !== strpos( $url, 'https://cabbagepay.com/woo-commerce/' ) || false === strpos( $url, '/plugin-version.json' ) ) return $done;
		return new WP_Error( 'voltera_version_check', 'Checked in wp-admin only.' );
	}

	/** The same proof as in voltera-prism-access.php: the request comes from www's server. */
	private static function from_storefront(): bool {
		$given  = $_SERVER['HTTP_X_VOLTERA_GATE'] ?? ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- only compared.
		$secret = class_exists( 'NVM_Headless_Bridge' ) ? (string) NVM_Headless_Bridge::secret() : '';
		return is_string( $given ) && 64 === strlen( $given ) && strlen( $secret ) >= 32
			&& hash_equals( hash_hmac( 'sha256', 'voltera-prism|server|v1', $secret ), $given );
	}

	public static function answer( $result, $request, $route, $handler ) {
		if ( null !== $result || ! $request instanceof WP_REST_Request || 'GET' !== $request->get_method() ) return $result;
		if ( ! in_array( $request->get_route(), self::ROUTES, true ) || ! is_callable( $handler['callback'] ?? null ) ) return $result;
		if ( ! empty( $_SERVER['HTTP_CART_TOKEN'] ) || ! self::from_storefront() ) return $result;

		$params = $request->get_query_params();
		ksort( $params );
		// The version is read before the list is built: a change in between makes it unused.
		$version = (string) wp_cache_get( 'version', self::GROUP, true );
		$key     = md5( wp_json_encode( array( $request->get_route(), $params, get_current_user_id(), $version ) ) );
		$lock    = 'lock-' . $key;

		$kept = wp_cache_get( $key, self::GROUP );
		if ( self::usable( $kept ) && time() - $kept['at'] < self::FRESH ) return self::response( $kept, 'hit' );

		$mine = wp_cache_add( $lock, 1, self::GROUP, self::LOCK );
		if ( ! $mine ) {
			if ( self::usable( $kept ) ) return self::response( $kept, 'stale' );
			for ( $until = microtime( true ) + self::WAIT; microtime( true ) < $until; ) {
				usleep( 200000 );
				$kept = wp_cache_get( $key, self::GROUP, true );
				if ( self::usable( $kept ) ) return self::response( $kept, 'shared' );
			}
		}

		try {
			$response = rest_ensure_response( call_user_func( $handler['callback'], $request ) );
			if ( $response instanceof WP_REST_Response && 200 === $response->get_status() && ! $response->get_links() ) {
				$body = wp_json_encode( $response->get_data() );
				if ( is_string( $body ) && strlen( $body ) > 2 && '[' === $body[0] ) {
					wp_cache_set( $key, array( 'at' => time(), 'body' => $body, 'headers' => $response->get_headers() ), self::GROUP, self::KEEP );
				}
			}
			return $response;
		} finally {
			if ( $mine ) wp_cache_delete( $lock, self::GROUP );
		}
	}

	private static function usable( $kept ): bool {
		return is_array( $kept ) && isset( $kept['at'], $kept['body'], $kept['headers'] );
	}

	private static function response( array $kept, string $how ): WP_REST_Response {
		// Objects stay objects, so {} is not sent as []; WordPress wants the rows themselves as arrays.
		$rows     = array_map( static fn( $row ) => (array) $row, (array) json_decode( $kept['body'] ) );
		$response = new WP_REST_Response( $rows, 200, $kept['headers'] );
		$response->header( 'X-Voltera-List', $how );
		return $response;
	}

	public static function post_changed( $id, $post = null ): void {
		if ( $post instanceof WP_Post && in_array( $post->post_type, array( 'product', 'product_variation' ), true ) ) self::drop();
	}

	public static function meta_changed( $meta_id, $post_id, $key ): void {
		if ( self::$changed || in_array( $key, self::QUIET_META, true ) ) return;
		if ( in_array( get_post_type( (int) $post_id ), array( 'product', 'product_variation' ), true ) ) self::drop();
	}

	/** At once, and again when the request ends, so a half-saved product is never kept. */
	public static function drop(): void {
		if ( self::$changed ) return;
		self::$changed = true;
		self::new_version();
		add_action( 'shutdown', array( self::class, 'new_version' ), 1000 );
	}

	public static function new_version(): void {
		wp_cache_set( 'version', uniqid( '', true ), self::GROUP );
	}
}

Voltera_Speed::boot();
