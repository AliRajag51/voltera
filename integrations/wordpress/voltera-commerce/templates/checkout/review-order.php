<?php
/**
 * The order summary, refreshed by WooCommerce on every change. The root keeps
 * the class its update_order_review fragment replaces, and every hook of the
 * stock template fires here.
 */
defined( 'ABSPATH' ) || exit;

$vco_cart  = WC()->cart;
$vco_count = $vco_cart->get_cart_contents_count();
$vco_hook  = static function ( string $hook ): void {
	// The checkout snippets print table rows on these hooks.
	ob_start();
	do_action( $hook );
	$html = trim( (string) ob_get_clean() );
	if ( '' !== $html ) echo '<table class="vco-extra"><tbody>' . $html . '</tbody></table>'; // phpcs:ignore -- printed by its own plugin
};
?>
<div class="shop_table woocommerce-checkout-review-order-table vco-review">
	<?php $vco_hook( 'woocommerce_review_order_before_cart_contents' ); ?>
	<?php
	$vco_print = static function ( string $cart_item_key, array $cart_item ): void {
		$_product = apply_filters( 'woocommerce_cart_item_product', $cart_item['data'], $cart_item, $cart_item_key );
		if ( ! $_product || ! $_product->exists() || $cart_item['quantity'] <= 0 || ! apply_filters( 'woocommerce_checkout_cart_item_visible', true, $cart_item, $cart_item_key ) ) return;
		$vco_is_var  = $_product->is_type( 'variation' );
		$vco_name    = apply_filters( 'woocommerce_cart_item_name', $vco_is_var ? $_product->get_title() : $_product->get_name(), $cart_item, $cart_item_key );
		$vco_variant = $vco_is_var ? wp_strip_all_tags( wc_get_formatted_variation( $_product, true, false, false ) ) : '';
		$vco_line    = Voltera_Checkout_Experience::line( $cart_item );
		?>
		<li class="vco-item <?php echo esc_attr( apply_filters( 'woocommerce_cart_item_class', 'cart_item', $cart_item, $cart_item_key ) ); ?><?php echo $vco_line['free'] ? ' is-free' : ''; ?>">
			<div class="vco-item__thumb"><?php echo $_product->get_image( 'woocommerce_thumbnail', array( 'class' => 'vco-item__img', 'loading' => 'lazy' ) ); // phpcs:ignore ?><span class="vco-item__qty" aria-label="Quantity <?php echo (int) $cart_item['quantity']; ?>"><?php echo (int) $cart_item['quantity']; ?></span></div>
			<div class="vco-item__info">
				<p class="vco-item__name"><?php echo wp_kses_post( $vco_name ); ?></p>
				<?php if ( '' !== $vco_variant ) : ?><p class="vco-item__variant"><?php echo esc_html( $vco_variant ); ?></p><?php endif; ?>
				<?php if ( '' !== $vco_line['note'] ) : ?><p class="vco-item__tag"><?php echo esc_html( $vco_line['note'] ); ?></p><?php endif; ?>
				<div class="vco-item__meta"><?php echo wc_get_formatted_cart_item_data( $cart_item ); // phpcs:ignore ?></div>
			</div>
			<div class="vco-item__price"><?php echo wp_kses_post( $vco_line['price'] ); ?></div>
		</li>
		<?php
	};
	$vco_lines = $vco_cart->get_cart();
	$vco_kits  = Voltera_Checkout_Experience::kits();
	?>
	<?php foreach ( $vco_kits as $vco_kit ) : ?>
		<?php
		$vco_parts = array_filter( array( $vco_kit['size'] . ' items', $vco_kit['free'] ? $vco_kit['free'] . ' free' : '', $vco_kit['gift'] ? 'Reconstitution Water' : '' ) );
		?>
		<section class="vco-kit" aria-label="Your Kit of <?php echo (int) $vco_kit['size']; ?> items">
			<header class="vco-kit__head">
				<div><p class="vco-kit__title">Your Kit of <?php echo (int) $vco_kit['size']; ?> items</p><p class="vco-kit__parts"><?php echo esc_html( implode( ' + ', $vco_parts ) ); ?></p></div>
				<span class="vco-kit__saved">Kit savings: <?php echo (int) $vco_kit['percent']; ?>%<?php if ( $vco_kit['saved'] > 0.005 ) echo wp_kses_post( ' (&minus;' . wc_price( $vco_kit['saved'] ) . ')' ); ?></span>
			</header>
			<ul class="vco-items"><?php
				foreach ( $vco_kit['keys'] as $vco_key ) {
					if ( isset( $vco_lines[ $vco_key ] ) ) $vco_print( (string) $vco_key, $vco_lines[ $vco_key ] );
					unset( $vco_lines[ $vco_key ] );
				}
			?></ul>
			<p class="vco-kit__total"><span>Kit total</span><span><?php echo wp_kses_post( wc_price( $vco_kit['total'] ) ); ?></span></p>
		</section>
	<?php endforeach; ?>
	<?php if ( $vco_lines ) : ?>
		<?php if ( $vco_kits ) : ?><p class="vco-kit__other">Other items</p><?php endif; ?>
		<ul class="vco-items" aria-label="Items in your order"><?php foreach ( $vco_lines as $vco_key => $vco_item ) $vco_print( (string) $vco_key, $vco_item ); ?></ul>
	<?php endif; ?>
	<?php $vco_hook( 'woocommerce_review_order_after_cart_contents' ); ?>

	<?php if ( wc_coupons_enabled() ) : ?>
		<div class="vco-coupon">
			<div class="vco-coupon__row">
				<label class="screen-reader-text" for="vco-coupon-code">Discount code</label>
				<input type="text" id="vco-coupon-code" class="vco-coupon__input" placeholder="Discount code" autocomplete="off" autocapitalize="characters" spellcheck="false">
				<button type="button" id="vco-apply-coupon" class="vco-btn vco-btn--ghost">Apply</button>
			</div>
			<div id="vco-coupon-message" class="vco-coupon__msg" role="status" aria-live="polite"></div>
		</div>
	<?php endif; ?>

	<div class="vco-totals">
		<div class="vco-row cart-subtotal"><span><?php echo esc_html( sprintf( 1 === (int) $vco_count ? 'Subtotal · %d item' : 'Subtotal · %d items', $vco_count ) ); ?></span><span id="vco-subtotal"><?php wc_cart_totals_subtotal_html(); ?></span></div>

		<?php foreach ( $vco_cart->get_coupons() as $vco_code => $vco_coupon ) : ?>
			<div class="vco-row cart-discount is-discount coupon-<?php echo esc_attr( sanitize_title( $vco_code ) ); ?>"><span><?php wc_cart_totals_coupon_label( $vco_coupon ); ?></span><span><?php wc_cart_totals_coupon_html( $vco_coupon ); ?></span></div>
		<?php endforeach; ?>

		<?php if ( $vco_cart->needs_shipping() && $vco_cart->show_shipping() ) : ?>
			<?php $vco_hook( 'woocommerce_review_order_before_shipping' ); ?>
			<div class="vco-row vco-row--shipping"><span>Shipping</span><span><?php
				$vco_ship = (float) $vco_cart->get_shipping_total();
				echo $vco_ship > 0 ? wp_kses_post( wc_price( $vco_ship ) ) : '<span class="vco-free">Free</span>';
			?></span></div>
			<?php $vco_hook( 'woocommerce_review_order_after_shipping' ); ?>
		<?php elseif ( $vco_cart->needs_shipping() ) : ?>
			<div class="vco-row vco-row--shipping"><span>Shipping</span><span class="vco-dim">Enter address</span></div>
		<?php endif; ?>

		<?php foreach ( $vco_cart->get_fees() as $vco_fee ) : ?>
			<div class="vco-row fee<?php echo (float) $vco_fee->total < 0 ? ' is-discount' : ''; ?>"><span><?php echo esc_html( $vco_fee->name ); ?></span><span><?php wc_cart_totals_fee_html( $vco_fee ); ?></span></div>
		<?php endforeach; ?>

		<?php if ( wc_tax_enabled() && ! $vco_cart->display_prices_including_tax() ) : ?>
			<?php if ( 'itemized' === get_option( 'woocommerce_tax_total_display' ) ) : ?>
				<?php foreach ( $vco_cart->get_tax_totals() as $vco_tax ) : ?>
					<div class="vco-row tax-rate"><span><?php echo esc_html( $vco_tax->label ); ?></span><span><?php echo wp_kses_post( $vco_tax->formatted_amount ); ?></span></div>
				<?php endforeach; ?>
			<?php else : ?>
				<div class="vco-row tax-total"><span><?php echo esc_html( WC()->countries->tax_or_vat() ); ?></span><span><?php wc_cart_totals_taxes_total_html(); ?></span></div>
			<?php endif; ?>
		<?php endif; ?>

		<?php $vco_hook( 'woocommerce_review_order_before_order_total' ); ?>
		<div class="vco-row vco-row--total order-total"><span>Total</span><span><small><?php echo esc_html( get_woocommerce_currency() ); ?></small> <strong><?php echo wp_kses_post( wc_price( (float) $vco_cart->get_total( 'edit' ) ) ); ?></strong></span></div>
		<?php $vco_hook( 'woocommerce_review_order_after_order_total' ); ?>
	</div>
</div>
