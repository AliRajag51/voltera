<?php
/** The affiliate login, registration and dashboard, in the storefront's design. */
defined( 'ABSPATH' ) || exit;

$vpp_view  = Voltera_Partner_Pages::view();
$vpp_store = Voltera_Checkout_Experience::store_url();
$vpp_text  = array(
	'login'    => array( 'Welcome back,', 'partner.', 'Sign in to see your links, referrals and payouts.' ),
	'register' => array( 'Become a Voltera', 'partner.', 'Tell us about you and your audience. Our team reviews every application.' ),
	'area'     => array( 'Partner', 'Dashboard.', 'Your links, referrals and payouts in one place.' ),
)[ $vpp_view ];
$vpp_check = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';
$vpp_crumb = array( 'login' => 'Partner Login', 'register' => 'Apply', 'area' => 'Dashboard' )[ $vpp_view ];
$vpp_foot  = array(
	array( 'Shop', '/shop' ),
	array( 'COA', '/coa' ),
	array( 'Partner Program', '/partner-program' ),
	array( 'Contact', '/contact' ),
	array( 'FAQs', '/faqs' ),
	array( 'Terms & Conditions', '/terms-and-conditions' ),
);
?><!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div class="vco vpp-page" id="vco-checkout">
	<?php require __DIR__ . '/checkout/header.php'; ?>

	<div class="vpp-hero">
		<div class="vpp-shell">
			<nav class="vpp-crumbs" aria-label="Breadcrumb"><a href="<?php echo esc_url( $vpp_store . '/' ); ?>">Home</a><span aria-hidden="true">/</span><a href="<?php echo esc_url( $vpp_store . '/partner-program' ); ?>">Partner Program</a><span aria-hidden="true">/</span><strong aria-current="page"><?php echo esc_html( $vpp_crumb ); ?></strong></nav>
			<h1><?php echo esc_html( $vpp_text[0] ); ?> <span><?php echo esc_html( $vpp_text[1] ); ?></span></h1>
			<p><?php echo esc_html( $vpp_text[2] ); ?></p>
		</div>
	</div>

	<main class="vpp-main">
		<div class="vpp-shell">
			<?php if ( 'area' === $vpp_view ) : ?>
				<div class="vpp-card vpp-card--area"><?php Voltera_Partner_Pages::content(); ?></div>
			<?php else : ?>
				<div class="vpp-split">
					<aside class="vpp-panel" aria-label="Why partner with Voltera">
						<p class="vpp-panel__big">20<small>%</small></p>
						<p class="vpp-panel__lead">commission on every approved referral sale</p>
						<ul>
							<li><?php echo $vpp_check; // phpcs:ignore ?><span><strong>Your own links</strong>Share them anywhere and see every click.</span></li>
							<li><?php echo $vpp_check; // phpcs:ignore ?><span><strong>Paid monthly</strong>Between the 1st and 7th of each month.</span></li>
							<li><?php echo $vpp_check; // phpcs:ignore ?><span><strong>Cash or store credit</strong>Choose store credit and get 20% extra.</span></li>
						</ul>
						<p class="vpp-panel__note">For laboratory research use only.</p>
					</aside>
					<section class="vpp-card">
						<?php
						ob_start();
						Voltera_Partner_Pages::content();
						$vpp_html = (string) ob_get_clean();
						if ( 'login' === $vpp_view && false === strpos( $vpp_html, '<form' ) ) :
							// The dashboard, opened while signed out.
							?>
							<h2 class="affwp-form-heading">Please log in first</h2>
							<p>Your dashboard opens after you sign in.</p>
							<a class="vpp-btn" href="<?php echo esc_url( Voltera_Partner_Pages::link( 'affiliate-login' ) ); ?>">Log In</a>
							<?php
						else :
							echo $vpp_html; // phpcs:ignore WordPress.Security.EscapeOutput -- AffiliateWP's own block
						endif;
						?>
						<?php if ( 'login' === $vpp_view ) : ?>
							<p class="vpp-switch">Not a partner yet? <a href="<?php echo esc_url( Voltera_Partner_Pages::link( 'affiliate-registration' ) ); ?>">Apply now</a></p>
						<?php endif; ?>
					</section>
				</div>
			<?php endif; ?>
		</div>
	</main>

	<footer class="vpp-foot">
		<div class="vpp-shell">
			<p class="vpp-foot__name">Voltera Sciences</p>
			<nav aria-label="Footer"><?php foreach ( $vpp_foot as $vpp_l ) : ?><a href="<?php echo esc_url( $vpp_store . $vpp_l[1] ); ?>"><?php echo esc_html( $vpp_l[0] ); ?></a><?php endforeach; ?></nav>
			<p class="vpp-foot__small">For laboratory and in-vitro research use only. Not for human or animal consumption. &copy; <?php echo esc_html( gmdate( 'Y' ) ); ?> Voltera Sciences.</p>
		</div>
	</footer>
</div>
<?php wp_footer(); ?>
</body>
</html>
