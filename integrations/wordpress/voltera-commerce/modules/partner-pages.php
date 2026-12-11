<?php
/**
 * Partner pages: the affiliate login, registration and dashboard, dressed like
 * the storefront.
 *
 * Presentation only. AffiliateWP still prints its own blocks and does all of
 * the work: signing in, applications, links, referrals and payouts. This gives
 * those three pages the storefront's header, colours and type in place of the
 * old theme.
 *
 * WooCommerce > Partner pages: `off`, `preview` (administrators only), `on`.
 * An administrator can look at the signed-out pages by adding ?vpp_show=login
 * or ?vpp_show=register to the dashboard's address.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Partner_Pages {

	const OPTION = 'voltera_partner_pages';
	const HANDLE = 'voltera-partner-pages';

	public static function boot(): void {
		add_action( 'wp', array( self::class, 'on_wp' ), 20 );
		add_filter( 'body_class', array( self::class, 'body_class' ) );
		add_action( 'admin_menu', array( self::class, 'menu' ), 61 );
		add_action( 'admin_post_' . self::OPTION, array( self::class, 'save' ) );
	}

	/* ---------------------------------------------------------------- switch */

	public static function mode(): string {
		$mode = (string) get_option( self::OPTION, 'off' );
		return in_array( $mode, array( 'on', 'preview' ), true ) ? $mode : 'off';
	}

	private static function allowed(): bool {
		$mode = self::mode();
		return 'on' === $mode || ( 'preview' === $mode && current_user_can( 'manage_options' ) );
	}

	/** 'login', 'register', 'area', or '' when this is not a partner page. */
	private static function page_kind(): string {
		if ( ! is_singular( 'page' ) ) return '';
		$id = (int) get_queried_object_id();
		if ( function_exists( 'affwp_get_affiliate_area_page_id' ) && $id && $id === (int) affwp_get_affiliate_area_page_id() ) return 'area';
		$post = get_post( $id );
		if ( ! $post ) return '';
		if ( has_block( 'affiliatewp/affiliate-area', $post ) ) return 'area';
		if ( has_block( 'affiliatewp/login', $post ) ) return 'login';
		if ( has_block( 'affiliatewp/registration', $post ) ) return 'register';
		return '';
	}

	/** What this request shows. A signed-out visitor to the dashboard gets the login. */
	public static function view(): string {
		static $view = null;
		if ( null !== $view ) return $view;
		if ( ! did_action( 'wp' ) || is_admin() ) return '';
		if ( ! self::allowed() ) return $view = '';
		$view = self::page_kind();
		if ( 'area' === $view ) {
			$show = self::asked();
			if ( '' !== $show ) $view = $show;
			elseif ( ! is_user_logged_in() ) $view = 'login';
			// Signed in but not a partner yet: AffiliateWP prints the application.
			elseif ( function_exists( 'affwp_is_affiliate' ) && ! affwp_is_affiliate() ) $view = 'register';
		}
		return $view;
	}

	/** An administrator asking to look at the signed-out pages. */
	private static function asked(): string {
		// phpcs:ignore WordPress.Security.NonceVerification -- a read-only view switch for administrators.
		$show = isset( $_GET['vpp_show'] ) ? sanitize_key( wp_unslash( $_GET['vpp_show'] ) ) : '';
		return in_array( $show, array( 'login', 'register' ), true ) && current_user_can( 'manage_options' ) ? $show : '';
	}

	/* ------------------------------------------------------------------ page */

	public static function on_wp(): void {
		if ( '' === self::view() ) return;
		add_filter( 'template_include', array( self::class, 'template' ), PHP_INT_MAX );
		add_action( 'wp_enqueue_scripts', array( self::class, 'enqueue' ), 99999 );
		remove_action( 'wp_head', 'wp_custom_css_cb', 101 );
		// The dashboard draws itself from these.
		add_filter( 'affwp_brand_color', static fn () => '#152e4d' );
		add_filter( 'affwp_brand_color_text', static fn () => '#ffffff' );
		add_filter( 'affwp_portal_font_family', static fn () => '"DM Sans", sans-serif' );
		add_filter( 'affwp_portal_heading_family', static fn () => 'Poppins, sans-serif' );
	}

	public static function template( $template ) {
		if ( is_string( $template ) && false !== strpos( $template, 'coming-soon' ) ) return $template;
		$ours = dirname( __DIR__ ) . '/templates/partner-page.php';
		return is_file( $ours ) ? $ours : $template;
	}

	public static function body_class( $classes ) {
		$view = self::view();
		if ( '' !== $view ) array_push( $classes, 'vco-checkout', 'vpp', 'vpp--' . $view );
		return $classes;
	}

	public static function enqueue(): void {
		foreach ( (array) wp_styles()->queue as $handle ) {
			if ( preg_match( '/^(?!elementor-(?:frontend|post-(?:6|393))$|widget-(?:form|image|heading)$|e-popup$|e-animation)(ct-|blocksy|elementor|e-|widget-|global-styles|classic-theme|dapfforwc|dgwt|woo-variation)/', (string) $handle ) ) wp_dequeue_style( $handle );
		}
		foreach ( array( 'ct-scripts', 'ct-elementor-scripts' ) as $handle ) wp_dequeue_script( $handle );

		$dir = dirname( __DIR__ );
		$url = plugins_url( 'assets/', $dir . '/voltera-commerce.php' );
		$ver = static fn ( string $file ): string => is_file( "$dir/assets/$file" ) ? (string) filemtime( "$dir/assets/$file" ) : '1';
		wp_enqueue_style( 'voltera-checkout-experience', $url . 'checkout-experience.css', array(), $ver( 'checkout-experience.css' ) );
		wp_enqueue_style( self::HANDLE, $url . 'partner-pages.css', array( 'voltera-checkout-experience' ), $ver( 'partner-pages.css' ) );
		wp_enqueue_script( 'voltera-checkout-experience', $url . 'checkout-experience.js', array( 'jquery' ), $ver( 'checkout-experience.js' ), true );
	}

	/** The page's own block, exactly as AffiliateWP prints it. */
	public static function content(): void {
		$show = self::asked();
		if ( '' === $show ) {
			while ( have_posts() ) {
				the_post();
				the_content();
			}
			return;
		}
		// A look at the signed-out page, for an administrator. Nothing is signed out.
		$slug = 'login' === $show ? 'affiliate-login' : 'affiliate-registration';
		$page = get_page_by_path( $slug );
		$me   = get_current_user_id();
		// AffiliateWP reads the form's button from the current page.
		$keep            = $GLOBALS['post'] ?? null;
		$GLOBALS['post'] = $page;
		wp_set_current_user( 0 );
		try {
			echo $page ? do_shortcode( do_blocks( $page->post_content ) ) : ''; // phpcs:ignore WordPress.Security.EscapeOutput -- the page's own blocks
		} finally {
			wp_set_current_user( $me );
			$GLOBALS['post'] = $keep;
		}
	}

	public static function link( string $slug ): string {
		$page = get_page_by_path( $slug );
		return $page ? (string) get_permalink( $page ) : home_url( '/' . $slug . '/' );
	}

	/* ----------------------------------------------------------- the store */

	/** The public storefront, for these pages' links. */
	public static function store_url(): string {
		$url = untrailingslashit( (string) get_option( 'nvm_bridge_frontend_url', '' ) );
		return 0 === strpos( $url, 'https://' ) ? $url : '';
	}

	/* ------------------------------------------------------------ admin page */

	public static function menu(): void {
		add_submenu_page( 'woocommerce', 'Partner pages', 'Partner pages', 'manage_options', 'voltera-partner-pages', array( self::class, 'page' ) );
	}

	public static function page(): void {
		$mode = self::mode();
		echo '<div class="wrap"><h1>Partner pages</h1><p>The affiliate login, registration and dashboard in the new site\'s design. Links, referrals and payouts are not affected.</p>';
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::OPTION ) . '">';
		wp_nonce_field( self::OPTION );
		echo '<select name="mode">';
		foreach ( array( 'off' => 'Off, nobody', 'preview' => 'Preview, administrators only', 'on' => 'On, everyone' ) as $value => $label ) {
			echo '<option value="' . esc_attr( $value ) . '"' . selected( $mode, $value, false ) . '>' . esc_html( $label ) . '</option>';
		}
		echo '</select> ';
		submit_button( 'Save', 'primary', 'submit', false );
		echo '</form></div>';
	}

	public static function save(): void {
		if ( ! current_user_can( 'manage_options' ) ) wp_die( 'Not allowed.' );
		check_admin_referer( self::OPTION );
		$mode = isset( $_POST['mode'] ) ? sanitize_key( wp_unslash( $_POST['mode'] ) ) : 'off';
		update_option( self::OPTION, in_array( $mode, array( 'off', 'preview', 'on' ), true ) ? $mode : 'off' );
		wp_safe_redirect( admin_url( 'admin.php?page=voltera-partner-pages' ) );
		exit;
	}
}

Voltera_Partner_Pages::boot();
