<?php
/**
 * The storefront's header, on the checkout. Same links, order and icons as
 * src/components/Header.jsx. The bag goes back to the cart.
 */
defined( 'ABSPATH' ) || exit;

$vco_s    = Voltera_Checkout_Experience::store_url();
$vco_cart = Voltera_Checkout_Experience::cart_url();
$vco_logo = Voltera_Checkout_Experience::asset( 'logo.webp' );
$vco_svg  = static function ( string $inner, int $size = 24, string $stroke = '1.7' ): string {
	return '<svg width="' . $size . '" height="' . $size . '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' . $stroke . '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . $inner . '</svg>';
};
$vco_x    = '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>';
$vco_user = '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>';
$vco_down = '<path d="m6 9 6 6 6-6"/>';
$vco_next = '<path d="m9 18 6-6-6-6"/>';

$vco_links = array(
	array( 'Home', '/' ),
	array( 'Shop', '/shop' ),
	array( 'COA', '/coa' ),
	array( 'Contact', '/contact' ),
	array( 'Partner Program', '/partner-program' ),
);
$vco_shop  = array(
	array( 'All', '/shop', 'Browse the full research catalog.', '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>' ),
	array( 'Lyophilized', '/shop?category=lyophilized', 'Freeze-dried compounds supplied as powder.', '<path d="m10 20-1.25-2.5L6 18"/><path d="M10 4 8.75 6.5 6 6"/><path d="m14 20 1.25-2.5L18 18"/><path d="m14 4 1.25 2.5L18 6"/><path d="m17 21-3-6h-4"/><path d="m17 3-3 6 1.5 3"/><path d="M2 12h6.5L10 9"/><path d="m20 10-1.5 2 1.5 2"/><path d="M22 12h-6.5L14 15"/><path d="m4 10 1.5 2L4 14"/><path d="m7 21 3-6-1.5-3"/><path d="m7 3 3 6h4"/>' ),
	array( 'Complex / Elixirs', '/shop?category=complex-elixirs', 'Multi-compound blends and liquid formulations.', '<path d="M10 2v6.292a7 7 0 1 0 4 0V2"/><path d="M5 15h14"/><path d="M8.5 2h7"/>' ),
	array( 'Sprays', '/shop?category=sprays', 'Research compounds supplied in spray format.', '<path d="M3 3h.01"/><path d="M7 5h.01"/><path d="M11 7h.01"/><path d="M3 7h.01"/><path d="M7 9h.01"/><path d="M3 11h.01"/><rect width="4" height="4" x="15" y="5"/><path d="m19 9 2 2v10c0 .6-.4 1-1 1h-6c-.6 0-1-.4-1-1V11l2-2"/><path d="m13 14 8-2"/><path d="m13 19 8-2"/>' ),
	array( 'Research Supplies', '/shop?category=supplies', 'Bacteriostatic water for reconstitution.', '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>' ),
	array( 'Build Your Own Kit', '/build-your-own-kit', 'Choose your own mix of research products.', '<path d="M12 22V12"/><path d="M16 17h6"/><path d="M19 14v6"/><path d="M21 10.535V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.675-.955"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 8.997 5.148"/>' ),
);
// phpcs:disable WordPress.Security.EscapeOutput.OutputNotEscaped -- the icons are the constants above
?>
<header class="vco-head" data-vco-head>
	<div class="vco-head__pill">
		<a class="vco-head__logo" href="<?php echo esc_url( $vco_s . '/' ); ?>" aria-label="Voltera Sciences home"><img src="<?php echo esc_url( $vco_logo ); ?>" alt="Voltera Sciences" width="480" height="125"></a>
		<nav class="vco-head__nav" aria-label="Main navigation">
			<?php foreach ( $vco_links as $vco_l ) : ?>
				<?php if ( 'Shop' === $vco_l[0] ) : ?>
					<div class="vco-head__shop" data-vco-shop>
						<button type="button" aria-expanded="false" aria-controls="vco-shop-menu">Shop <?php echo $vco_svg( $vco_down, 16, '2.2' ); ?></button>
						<div class="vco-head__menu" id="vco-shop-menu">
							<ul>
								<?php foreach ( $vco_shop as $vco_c ) : ?>
									<li><a href="<?php echo esc_url( $vco_s . $vco_c[1] ); ?>"><span class="vco-head__icon"><?php echo $vco_svg( $vco_c[3], 20 ); ?></span><span><strong><?php echo esc_html( $vco_c[0] ); ?></strong><small><?php echo esc_html( $vco_c[2] ); ?></small></span></a></li>
								<?php endforeach; ?>
							</ul>
						</div>
					</div>
				<?php else : ?>
					<a href="<?php echo esc_url( $vco_s . $vco_l[1] ); ?>"><?php echo esc_html( $vco_l[0] ); ?></a>
				<?php endif; ?>
			<?php endforeach; ?>
		</nav>
		<div class="vco-head__tools">
			<a href="<?php echo esc_url( $vco_s . '/account' ); ?>" aria-label="My account"><?php echo $vco_svg( $vco_user ); ?></a>
			<a class="vco-head__bag" href="<?php echo esc_url( $vco_cart ); ?>" aria-label="Back to the cart"><?php echo $vco_svg( '<path d="M16 10a4 4 0 0 1-8 0"/><path d="M3.103 6.034h17.794"/><path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"/>' ); ?><span class="vco-cart-count"><?php echo function_exists( 'WC' ) && WC()->cart ? (int) WC()->cart->get_cart_contents_count() : 0; ?></span></a>
			<button type="button" class="vco-head__burger" aria-label="Open navigation menu" aria-expanded="false" aria-controls="vco-side-menu" data-vco-menu-open><?php echo $vco_svg( '<path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>', 26 ); ?></button>
		</div>
	</div>
</header>

<div class="vco-drawer" id="vco-side-menu" role="dialog" aria-modal="true" aria-label="Menu" hidden>
	<div class="vco-drawer__shade" data-vco-menu-close></div>
	<div class="vco-drawer__panel">
		<div class="vco-drawer__top"><img src="<?php echo esc_url( $vco_logo ); ?>" alt="Voltera Sciences" width="160"><button type="button" aria-label="Close menu" data-vco-menu-close><?php echo $vco_svg( $vco_x, 20, '2' ); ?></button></div>
		<nav aria-label="Menu">
			<p>Explore Voltera Sciences</p>
			<?php foreach ( $vco_links as $vco_l ) : ?>
				<?php if ( 'Shop' === $vco_l[0] ) : ?>
					<details><summary>Shop <?php echo $vco_svg( $vco_down, 15, '2' ); ?></summary>
						<ul><?php foreach ( $vco_shop as $vco_c ) : ?><li><a href="<?php echo esc_url( $vco_s . $vco_c[1] ); ?>"><?php echo esc_html( $vco_c[0] ); ?></a></li><?php endforeach; ?></ul>
					</details>
				<?php else : ?>
					<a href="<?php echo esc_url( $vco_s . $vco_l[1] ); ?>"><?php echo esc_html( $vco_l[0] ); ?> <?php echo $vco_svg( $vco_next, 17, '2' ); ?></a>
				<?php endif; ?>
			<?php endforeach; ?>
			<p class="vco-drawer__gap">Your Account</p>
			<a href="<?php echo esc_url( $vco_s . '/account' ); ?>">My Account <?php echo $vco_svg( $vco_next, 17, '2' ); ?></a>
			<a href="<?php echo esc_url( $vco_cart ); ?>">Back to cart <?php echo $vco_svg( $vco_next, 17, '2' ); ?></a>
		</nav>
	</div>
</div>
