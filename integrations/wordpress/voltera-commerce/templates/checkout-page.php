<?php
/** The checkout's own document: no theme chrome. wp_head and wp_footer stay; the gateways need both. */
defined( 'ABSPATH' ) || exit;
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php
wp_body_open();
ob_start();
while ( have_posts() ) {
	the_post();
	the_content();
}
$vco_content = (string) ob_get_clean();
// The order received page signed out shows WooCommerce's login instead of our template: frame it the same way.
if ( Voltera_Checkout_Experience::is_thanks() && false === strpos( $vco_content, 'vco--thanks' ) ) {
	echo '<div class="vco vco--thanks">';
	require __DIR__ . '/checkout/header.php';
	echo '<main class="vco-thanks--plain">' . $vco_content . '</main></div>'; // phpcs:ignore -- WooCommerce's own output
} else {
	echo $vco_content; // phpcs:ignore -- the page's own content
}
wp_footer();
?>
</body>
</html>
