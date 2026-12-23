<?php
/**
 * Voltera order received page (modules/checkout-experience.php).
 *
 * Same hooks, in the same order, as WooCommerce's checkout/thankyou.php, so the
 * Zelle, Cash App and Venmo instructions, the tracking and the order details
 * still print; only the page around them is new.
 *
 * @var WC_Order|false $order
 */
defined( 'ABSPATH' ) || exit;

$vco_store = Voltera_Checkout_Experience::store_url();
$vco_check = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
$vco_alert = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8v5"/><path d="M12 16.5h.01"/><circle cx="12" cy="12" r="9.5"/></svg>';
?>
<div class="vco vco--thanks">
	<?php require __DIR__ . '/header.php'; ?>

	<main class="vco-thanks woocommerce-order">
		<?php if ( $order ) : ?>
			<?php do_action( 'woocommerce_before_thankyou', $order->get_id() ); ?>

			<?php if ( $order->has_status( 'failed' ) ) : ?>
				<?php
				$vco_failed = esc_html__( 'Unfortunately your order cannot be processed as the originating bank/merchant has declined your transaction. Please attempt your purchase again.', 'woocommerce' );
				$vco_text   = apply_filters( 'woocommerce_thankyou_order_failed_text', $vco_failed, $order );
				$vco_text   = is_string( $vco_text ) ? $vco_text : $vco_failed;
				?>
				<section class="vco-thanks__hero vco-thanks__hero--failed">
					<span class="vco-thanks__badge"><?php echo $vco_alert; // phpcs:ignore -- constant ?></span>
					<h1>Payment not completed</h1>
					<p class="woocommerce-notice woocommerce-notice--error woocommerce-thankyou-order-failed"><?php echo wp_kses_post( $vco_text ); ?></p>
					<div class="vco-thanks__actions">
						<a class="vco-thanks__btn" href="<?php echo esc_url( $order->get_checkout_payment_url() ); ?>">Try payment again</a>
						<a class="vco-thanks__btn vco-thanks__btn--ghost" href="<?php echo esc_url( Voltera_Checkout_Experience::cart_url() ); ?>">Back to cart</a>
					</div>
				</section>
			<?php else : ?>
				<?php $vco_name = trim( (string) $order->get_billing_first_name() ); ?>
				<section class="vco-thanks__hero">
					<span class="vco-thanks__badge"><?php echo $vco_check; // phpcs:ignore -- constant ?></span>
					<p class="vco-thanks__eyebrow">Order confirmed</p>
					<h1><?php echo esc_html( '' !== $vco_name ? sprintf( 'Thank you, %s!', $vco_name ) : 'Thank you for your order!' ); ?></h1>
					<p class="vco-thanks__lead woocommerce-notice woocommerce-notice--success woocommerce-thankyou-order-received">
						Your order <strong>#<?php echo esc_html( $order->get_order_number() ); ?></strong> has been received. A confirmation email is on its way with your order details.
					</p>

					<ul class="vco-thanks__overview woocommerce-order-overview woocommerce-thankyou-order-details order_details">
						<li><span>Order number</span><strong><?php echo esc_html( $order->get_order_number() ); ?></strong></li>
						<li><span>Date</span><strong><?php echo esc_html( wc_format_datetime( $order->get_date_created() ) ); ?></strong></li>
						<?php if ( is_user_logged_in() && $order->get_user_id() === get_current_user_id() && $order->get_billing_email() ) : ?>
							<li><span>Email</span><strong><?php echo esc_html( $order->get_billing_email() ); ?></strong></li>
						<?php endif; ?>
						<li><span>Total</span><strong><?php echo wp_kses_post( $order->get_formatted_order_total() ); ?></strong></li>
						<?php if ( $order->get_payment_method_title() ) : ?>
							<li><span>Payment method</span><strong><?php echo wp_kses_post( $order->get_payment_method_title() ); ?></strong></li>
						<?php endif; ?>
					</ul>
				</section>
			<?php endif; ?>

			<?php
			ob_start();
			do_action( 'woocommerce_thankyou_' . $order->get_payment_method(), $order->get_id() );
			$vco_pay = trim( (string) ob_get_clean() );
			if ( '' !== $vco_pay ) {
				echo '<section class="vco-thanks__card vco-thanks__pay" aria-label="Payment instructions">' . $vco_pay . '</section>'; // phpcs:ignore -- the gateway's own output
			}
			?>

			<div class="vco-thanks__details">
				<?php do_action( 'woocommerce_thankyou', $order->get_id() ); ?>
			</div>

			<div class="vco-thanks__actions vco-thanks__actions--end">
				<a class="vco-thanks__btn" href="<?php echo esc_url( $vco_store . '/shop' ); ?>">Continue shopping</a>
				<?php if ( is_user_logged_in() ) : ?>
					<a class="vco-thanks__btn vco-thanks__btn--ghost" href="<?php echo esc_url( $vco_store . '/account' ); ?>">View my orders</a>
				<?php endif; ?>
			</div>
		<?php else : ?>
			<section class="vco-thanks__hero">
				<span class="vco-thanks__badge"><?php echo $vco_check; // phpcs:ignore -- constant ?></span>
				<h1>Thank you</h1>
				<p class="vco-thanks__lead woocommerce-notice woocommerce-notice--success woocommerce-thankyou-order-received"><?php echo esc_html( apply_filters( 'woocommerce_thankyou_order_received_text', __( 'Thank you. Your order has been received.', 'woocommerce' ), false ) ); ?></p>
				<div class="vco-thanks__actions"><a class="vco-thanks__btn" href="<?php echo esc_url( $vco_store . '/shop' ); ?>">Continue shopping</a></div>
			</section>
		<?php endif; ?>

		<p class="vco-thanks__ruo"><span>For Research Use Only</span> All products are sold strictly for laboratory research. Not for human or veterinary use.</p>
	</main>
</div>
