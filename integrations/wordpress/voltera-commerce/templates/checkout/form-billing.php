<?php
/**
 * Contact and delivery fields. The same fields and names as WooCommerce's own
 * template; the email simply comes first.
 *
 * @var WC_Checkout $checkout
 */
defined( 'ABSPATH' ) || exit;

$vco_fields = $checkout->get_checkout_fields( 'billing' );
?>
<section class="vco-section" aria-labelledby="vco-contact-h">
	<div class="vco-section__head"><h2 id="vco-contact-h">Contact</h2></div>
	<div class="vco-fields">
		<?php
		if ( isset( $vco_fields['billing_email'] ) ) {
			Voltera_Checkout_Experience::field( 'billing_email', $vco_fields['billing_email'], $checkout->get_value( 'billing_email' ) );
		}
		?>
	</div>
</section>
<section class="vco-section vco-section--delivery woocommerce-billing-fields" aria-labelledby="vco-delivery-h">
	<div class="vco-section__head"><h2 id="vco-delivery-h">Delivery</h2></div>
	<?php do_action( 'woocommerce_before_checkout_billing_form', $checkout ); ?>
	<div class="vco-fields">
		<?php
		$vco_first = array( 'billing_country', 'billing_first_name', 'billing_last_name' );
		$vco_order = array_merge( array_intersect( $vco_first, array_keys( $vco_fields ) ), array_diff( array_keys( $vco_fields ), $vco_first, array( 'billing_email' ) ) );
		foreach ( $vco_order as $vco_key ) {
			Voltera_Checkout_Experience::field( $vco_key, $vco_fields[ $vco_key ], $checkout->get_value( $vco_key ) );
		}
		?>
	</div>
	<?php do_action( 'woocommerce_after_checkout_billing_form', $checkout ); ?>
	<?php if ( ! is_user_logged_in() && $checkout->is_registration_enabled() ) : ?>
		<div class="woocommerce-account-fields">
			<?php if ( ! $checkout->is_registration_required() ) : ?>
				<p class="form-row create-account"><label class="woocommerce-form__label woocommerce-form__label-for-checkbox checkbox"><input class="woocommerce-form__input-checkbox input-checkbox" id="createaccount" type="checkbox" name="createaccount" value="1"> <span>Create an account?</span></label></p>
			<?php endif; ?>
			<?php do_action( 'woocommerce_before_checkout_registration_form', $checkout ); ?>
			<div class="create-account vco-fields">
				<?php
				foreach ( (array) $checkout->get_checkout_fields( 'account' ) as $vco_key => $vco_field ) {
					Voltera_Checkout_Experience::field( $vco_key, $vco_field, $checkout->get_value( $vco_key ) );
				}
				?>
			</div>
			<?php do_action( 'woocommerce_after_checkout_registration_form', $checkout ); ?>
		</div>
	<?php endif; ?>
</section>
