<?php
/**
 * Voltera one-page checkout (modules/checkout-experience.php).
 *
 * @var WC_Checkout $checkout
 */
defined( 'ABSPATH' ) || exit;

$vco_store = Voltera_Checkout_Experience::store_url();
$vco_cards = WC()->plugin_url() . '/assets/images/icons/credit-cards/';
$vco_terms = home_url( '/terms-conditions/' );
?>
<div class="vco" id="vco-checkout">
	<?php require __DIR__ . '/header.php'; ?>

	<div class="vco-notices">
		<?php
		woocommerce_output_all_notices();
		do_action( 'woocommerce_before_checkout_form', $checkout );
		?>
	</div>

	<?php if ( ! $checkout->is_registration_enabled() && $checkout->is_registration_required() && ! is_user_logged_in() ) : ?>
		<p class="vco-signin"><?php echo esc_html( apply_filters( 'woocommerce_checkout_must_be_logged_in_message', 'You must be logged in to checkout.' ) ); ?> <a href="<?php echo esc_url( $vco_store . '/account?from=%2Fcheckout' ); ?>">Sign in</a></p>
	<?php else : ?>
	<form name="checkout" method="post" class="checkout woocommerce-checkout vco-form" action="<?php echo esc_url( wc_get_checkout_url() ); ?>" enctype="multipart/form-data" aria-label="Checkout">
		<input type="hidden" name="vco_layout" value="1">
		<div class="vco-grid">
			<details class="vco-mobile-summary">
				<summary>
					<span class="vco-mobile-summary__label"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg> <span class="vco-show">Show order summary</span><span class="vco-hide">Hide order summary</span> <span class="vco-caret" aria-hidden="true"></span></span>
					<?php echo Voltera_Checkout_Experience::mobile_total(); // phpcs:ignore -- escaped inside ?>
				</summary>
				<div class="vco-mobile-summary__body" data-vco-summary-slot="mobile"></div>
			</details>

			<main class="vco-main">
				<a class="vco-back" href="<?php echo esc_url( Voltera_Checkout_Experience::cart_url() ); ?>"><span aria-hidden="true">&larr;</span> Return to cart</a>
				<?php do_action( 'woocommerce_checkout_before_customer_details' ); ?>
				<ul class="vco-marks-row" aria-label="Accepted cards">
					<?php foreach ( array( 'visa' => 'Visa', 'mastercard' => 'Mastercard', 'amex' => 'American Express', 'discover' => 'Discover' ) as $vco_card => $vco_name ) : ?>
						<li><img src="<?php echo esc_url( $vco_cards . $vco_card . '.svg' ); ?>" alt="<?php echo esc_attr( $vco_name ); ?>" width="38" height="24"></li>
					<?php endforeach; ?>
				</ul>

				<div id="customer_details">
					<?php do_action( 'woocommerce_checkout_billing' ); ?>
					<div class="vco-ship-to"><?php do_action( 'woocommerce_checkout_shipping' ); ?></div>
				</div>
				<?php do_action( 'woocommerce_checkout_after_customer_details' ); ?>

				<section class="vco-section" aria-labelledby="vco-ship-h">
					<div class="vco-section__head"><h2 id="vco-ship-h">Shipping method</h2></div>
					<?php Voltera_Checkout_Experience::render_shipping(); ?>
				</section>

				<section class="vco-section vco-section--freeship" aria-labelledby="vco-free-h">
					<div class="vco-section__head"><h2 id="vco-free-h">Free Shipping Unlock</h2></div>
					<?php Voltera_Checkout_Experience::render_free_shipping(); ?>
				</section>

				<section class="vco-section vco-section--payment" aria-labelledby="vco-pay-h">
					<div class="vco-section__head"><h2 id="vco-pay-h">Payment</h2></div>
					<?php woocommerce_checkout_payment(); ?>
				</section>

				<footer class="vco-legal"><a href="<?php echo esc_url( $vco_terms ); ?>" target="_blank" rel="noopener">Terms and policies</a></footer>
			</main>

			<aside class="vco-side" aria-label="Order summary">
				<div class="vco-side__inner" data-vco-summary-slot="desktop">
					<div class="vco-summary" id="vco-summary">
						<div class="vco-brandline"><p class="vco-brandline__name">Voltera Sciences</p><p class="vco-brandline__tag">Purity. Precision. Performance.</p></div>
						<?php do_action( 'woocommerce_checkout_before_order_review_heading' ); ?>
						<div id="order_review" class="woocommerce-checkout-review-order">
							<?php
							// WooCommerce also hangs the payment block here; it has its own section above.
							$vco_payment = has_action( 'woocommerce_checkout_order_review', 'woocommerce_checkout_payment' );
							if ( false !== $vco_payment ) remove_action( 'woocommerce_checkout_order_review', 'woocommerce_checkout_payment', $vco_payment );
							do_action( 'woocommerce_checkout_order_review' );
							if ( false !== $vco_payment ) add_action( 'woocommerce_checkout_order_review', 'woocommerce_checkout_payment', $vco_payment );
							?>
						</div>
						<div class="vco-addons"><?php do_action( 'woocommerce_checkout_before_order_review' ); ?></div>
						<?php do_action( 'woocommerce_checkout_after_order_review' ); ?>
					</div>
				</div>
				<div class="vco-promos">
					<ul class="vco-promos__track">
						<li class="vco-promo"><p class="vco-promo__eyebrow">Voltera Sciences</p><p class="vco-promo__title">A Real Team Behind Your Order</p><p class="vco-promo__text">Questions about an order? Our support team answers by email.</p><a href="mailto:support@volterasciences.com">Email our team</a></li>
						<li class="vco-promo"><p class="vco-promo__eyebrow">Voltera Sciences</p><p class="vco-promo__title">Quality You Can Verify</p><p class="vco-promo__text">Read the lab results and certificates of analysis for our batches.</p><a href="<?php echo esc_url( $vco_store . '/coa' ); ?>" target="_blank" rel="noopener">View lab results</a></li>
						<li class="vco-promo"><p class="vco-promo__eyebrow">Voltera Sciences</p><p class="vco-promo__title">Research Use Only</p><p class="vco-promo__text">Every product is sold strictly for laboratory research.</p><a href="<?php echo esc_url( $vco_terms ); ?>" target="_blank" rel="noopener">Read our terms</a></li>
					</ul>
					<div class="vco-dots" aria-hidden="true"><span class="is-on"></span><span></span><span></span></div>
				</div>
				<ul class="vco-trust">
					<li><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 6h12v9H2zM14 9h4.2l3.3 3.6V15H14z"/><circle cx="6" cy="17" r="2.1" fill="currentColor" stroke="#fff" stroke-width="1.2"/><circle cx="17.5" cy="17" r="2.1" fill="currentColor" stroke="#fff" stroke-width="1.2"/></svg><strong>Free shipping</strong><span>On orders over $150.</span></li>
					<li><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z"/><path d="m9 12 2 2 4-4"/></svg><strong>Certificates of analysis</strong><span><a href="<?php echo esc_url( $vco_store . '/coa' ); ?>" target="_blank" rel="noopener">View lab results</a></span></li>
					<li><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="5" height="7" rx="2" fill="currentColor"/><rect x="16.5" y="13" width="5" height="7" rx="2" fill="currentColor"/></svg><strong>Order support</strong><span><a href="mailto:support@volterasciences.com">Email our team</a></span></li>
				</ul>
			</aside>
		</div>
	</form>
	<?php endif; ?>
</div>
<?php
do_action( 'woocommerce_after_checkout_form', $checkout );
