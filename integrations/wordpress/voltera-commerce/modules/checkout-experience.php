<?php
/**
 * Checkout experience: the one-page checkout, as on NextGen Peptides.
 *
 * A presentation layer, not a new checkout. WooCommerce still owns the form
 * post, totals, shipping, coupons, every gateway and order creation. This swaps
 * the three templates that draw the page, adds the shipping choices and the
 * free-shipping bar as refreshable fragments, and leaves every hook and field
 * name in place so the checkout snippets (shipping protection, Bac Water, the
 * Research Use box, savings) keep working.
 *
 * Off by default: WooCommerce > Checkout experience. `preview` shows it to
 * administrators only; `on` is everyone. An administrator can compare with the
 * current checkout by adding ?vco_design=current to the checkout address.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Checkout_Experience {

	const OPTION    = 'voltera_checkout_experience';
	const HANDLE    = 'voltera-checkout-experience';
	const TEMPLATES = array( 'checkout/form-checkout.php', 'checkout/form-billing.php', 'checkout/review-order.php', 'checkout/thankyou.php' );
	const MARKER    = 'vco_layout=1';

	public static function boot(): void {
		// Not woocommerce_locate_template: WooCommerce keeps that answer in the object
		// cache, so an administrator's preview would reach every customer.
		add_filter( 'wc_get_template', array( self::class, 'locate' ), 50, 2 );
		add_filter( 'woocommerce_update_order_review_fragments', array( self::class, 'fragments' ), 120 );
		add_filter( 'body_class', array( self::class, 'body_class' ) );
		add_action( 'wp', array( self::class, 'on_wp' ), 20 );
		add_action( 'admin_menu', array( self::class, 'menu' ), 60 );
		add_action( 'admin_post_' . self::OPTION, array( self::class, 'save' ) );
		add_action( 'woocommerce_checkout_before_customer_details', array( self::class, 'card_down_notice' ), 5 );
		// The client, 2026-12-26: Zelle, Cash App and other payment discounts are an
		// extra on top and never count against free shipping or gift thresholds.
		add_filter( 'vtgr_merchandise_discount_fee_amount', array( self::class, 'skip_payment_discount' ), 10, 2 );
		// "Total savings" (a Fluent snippet) leaves out promotion fees such as
		// Christmas 10%: print it here instead, with them counted.
		add_action( 'woocommerce_review_order_before_order_total', array( self::class, 'total_savings_row' ), 19 );
		// Two Fluent snippets say "5%" in fixed text (the Zelle label, the side sales
		// tab). On checkout pages, say the rate ELEX actually gives (client,
		// 2026-12-27: 10% until the store moves to Prism).
		add_action( 'template_redirect', array( self::class, 'rate_text_start' ), 0 );
		add_filter( 'woocommerce_update_order_review_fragments', array( self::class, 'rate_text_fragments' ), PHP_INT_MAX );
		// The side "December Sale" tab (Fluent snippet 48) still sells the BOGO; the
		// New Year offers replaced it (client, 2027-01-01). Unhooked, the file untouched.
		add_action( 'wp', array( self::class, 'hide_old_sales_tab' ), 99 );
		// ELEX (priority 20) takes its percent of each product's full price. The
		// client, 2027-01-01: payment discounts come after the final price, after
		// coupons and promotions. Recalculated here, ELEX untouched.
		// Snippets 44 and 61 correct it again at 99999 and PHP_INT_MAX, on the price
		// after coupons but before promotion fees: this must be the very last word,
		// so it joins PHP_INT_MAX once every snippet has registered (wp_loaded).
		add_action( 'wp_loaded', static function () {
			add_action( 'woocommerce_cart_calculate_fees', array( self::class, 'payment_discount_after_offers' ), PHP_INT_MAX );
		} );
	}

	/**
	 * The payment discount as a percent of what the goods cost after coupons and
	 * promotion fees (New Year 35% off). Store credit and shipping protection are
	 * not part of it. Any doubt leaves ELEX's own amount in place.
	 */
	public static function payment_discount_after_offers( $cart ): void {
		try {
			if ( ! is_object( $cart ) || ! method_exists( $cart, 'fees_api' ) ) return;
			$fees = $cart->fees_api()->get_fees();
			if ( ! $fees ) return;
			$base = 0.0;
			foreach ( $cart->cart_contents as $item ) $base += (float) ( $item['line_total'] ?? 0 );
			foreach ( $fees as $fee ) {
				$amount = (float) ( $fee->amount ?? 0 );
				if ( $amount < 0 && ! self::is_payment_discount( $fee ) && ! preg_match( '/store credit/i', (string) ( $fee->name ?? '' ) ) ) $base += $amount;
			}
			$base = max( 0.0, $base );
			foreach ( $fees as $fee ) {
				if ( ! self::is_payment_discount( $fee ) ) continue;
				if ( ! preg_match( '/\((\d+(?:\.\d+)?)%\)/', (string) ( $fee->name ?? '' ), $m ) ) continue; // percentage rules only
				$fee->amount = -round( $base * (float) $m[1] / 100, wc_get_price_decimals() );
			}
		} catch ( \Throwable $error ) {
			return;
		}
	}

	public static function hide_old_sales_tab(): void {
		remove_action( 'wp_head', 'vs_rewards_sales_styles', 999 );
		remove_action( 'wp_body_open', 'vs_rewards_sales_markup', 999 );
		remove_action( 'wp_footer', 'vs_rewards_sales_markup', 999 );
		remove_action( 'wp_footer', 'vs_rewards_sales_script', 1000 );
	}

	/** The Zelle / Cash App / Venmo discount ELEX gives now, in percent (5 if unset). */
	public static function payment_rate(): float {
		$rate = 0.0;
		foreach ( (array) get_option( 'elex_discount_per_payment_method_options', array() ) as $rule ) {
			if ( 'yes' === ( $rule['checkbox_value'] ?? '' ) && 'percentage' === ( $rule['discount_type'] ?? '' ) ) {
				$rate = max( $rate, (float) ( $rule['value'] ?? 0 ) );
			}
		}
		return $rate > 0 ? $rate : 5.0;
	}

	public static function rate_text_start(): void {
		if ( is_admin() || wp_doing_ajax() || ! function_exists( 'is_checkout' ) || ! is_checkout() ) return;
		ob_start( array( self::class, 'rate_text' ) );
	}

	/**
	 * Swaps only the snippets' own fixed phrases, nothing else on the page: the
	 * "5%" payment wording, and "Bac Water", renamed Reconstitution Water
	 * (client, 2026-12-27).
	 */
	public static function rate_text( $html ) {
		if ( ! is_string( $html ) || '' === $html ) return $html;
		$from = array( 'Bac Water', 'Bac water', 'BAC WATER', 'bac water' );
		$to   = array( 'Reconstitution Water', 'Reconstitution water', 'RECONSTITUTION WATER', 'reconstitution water' );
		if ( abs( self::payment_rate() - 5.0 ) >= 0.001 ) {
			$pct  = rtrim( rtrim( number_format( self::payment_rate(), 2, '.', '' ), '0' ), '.' ) . '%';
			$from = array_merge( $from, array( '(5% Discount)', 'Save another 5%', 'extra 5% payment discount' ) );
			$to   = array_merge( $to, array( '(' . $pct . ' Discount)', 'Save another ' . $pct, 'extra ' . $pct . ' payment discount' ) );
		}
		return str_replace( $from, $to, $html );
	}

	/** The same swap for the parts checkout refreshes after each change. */
	public static function rate_text_fragments( $fragments ) {
		if ( ! is_array( $fragments ) ) return $fragments;
		foreach ( $fragments as $key => $html ) {
			if ( is_string( $html ) ) $fragments[ $key ] = self::rate_text( $html );
		}
		return $fragments;
	}

	/** The snippet's Total savings row, with promotion fees (negative, not payment discounts) added. */
	public static function total_savings_row(): void {
		if ( ! function_exists( 'voltera_bf_display_total_savings_row' ) || ! function_exists( 'voltera_bf_savings_card_data' ) || ! WC()->cart ) return;
		try {
			$summary = voltera_bf_savings_card_data();
			$total   = (float) ( $summary['total_savings'] ?? 0 );
			foreach ( (array) WC()->cart->get_fees() as $fee ) {
				$amount = (float) ( $fee->total ?? $fee->amount ?? 0 );
				if ( $amount < 0 && ! self::is_payment_discount( $fee ) ) $total += abs( $amount );
			}
		} catch ( \Throwable $error ) {
			return; // The snippet's own row stays.
		}
		remove_action( 'woocommerce_review_order_before_order_total', 'voltera_bf_display_total_savings_row', 20 );
		if ( $total <= 0.005 ) return;
		echo '<tr class="voltera-bf-total-savings"><th>Total savings</th><td data-title="Total savings">&minus;' . wp_kses_post( wc_price( $total ) ) . '</td></tr>';
	}

	/** A payment method's discount ("Discount for Using Zelle"), not a promotion. */
	public static function is_payment_discount( $fee ): bool {
		return (bool) preg_match( '/discount for using|payment/i', (string) ( $fee->name ?? '' ) );
	}

	/** The Bac Water / free shipping offer subtracts each negative fee: not payment discounts. */
	public static function skip_payment_discount( $amount, $fee = null ) {
		return $fee && self::is_payment_discount( $fee ) ? 0 : $amount;
	}

	/**
	 * What counts toward free shipping, as the offer counts it: goods after
	 * coupons and store credit, less promotion fees (Christmas 10%), never less
	 * payment discounts.
	 */
	public static function qualifying_total(): float {
		$cart  = WC()->cart;
		$total = (float) $cart->get_subtotal() - (float) $cart->get_discount_total();
		foreach ( (array) $cart->get_fees() as $fee ) {
			if ( (float) $fee->amount < 0 && ! self::is_payment_discount( $fee ) ) $total += (float) $fee->amount;
		}
		return max( 0.0, round( $total, wc_get_price_decimals() ) );
	}

	/**
	 * Card processing outage notice at the top of checkout. Shown while the
	 * option voltera_card_down_notice is "yes"; set it to "no" when cards work again.
	 */
	public static function card_down_notice(): void {
		if ( 'yes' !== get_option( 'voltera_card_down_notice', 'no' ) ) return;
		$rate = 0;
		foreach ( (array) get_option( 'elex_discount_per_payment_method_options', array() ) as $rule ) {
			if ( 'venmo' === ( $rule['id'] ?? '' ) && 'yes' === ( $rule['checkbox_value'] ?? '' ) ) $rate = (float) ( $rule['value'] ?? 0 );
		}
		$save = $rate > 0 ? ' and save <strong>' . esc_html( rtrim( rtrim( number_format( $rate, 2, '.', '' ), '0' ), '.' ) ) . '%</strong> while you do' : '';
		?>
		<style>
			.vco-cardnote { display: flex; gap: 14px; align-items: flex-start; margin: 14px 0 22px; padding: 18px 20px; border: 1.5px solid #e2b85f; border-radius: 14px; background: #fff7e8; color: #152e4d; }
			.vco-cardnote svg { flex: none; margin-top: 2px; color: #b9822b; }
			.vco-cardnote__title { margin: 0 0 4px; font-size: 17px; font-weight: 700; line-height: 1.3; }
			.vco-cardnote__text { margin: 0; font-size: 15px; line-height: 1.5; }
			@media (max-width: 600px) { .vco-cardnote { padding: 15px 16px; } .vco-cardnote__title { font-size: 16px; } .vco-cardnote__text { font-size: 14px; } }
		</style>
		<div class="vco-cardnote" role="status">
			<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/></svg>
			<div>
				<p class="vco-cardnote__title">Card payments are briefly unavailable</p>
				<p class="vco-cardnote__text">We're working with our processor to get card payments running again. You can still complete your order with <strong>Zelle, Cash App or Venmo</strong><?php echo $save; // phpcs:ignore -- built from escaped parts ?>.</p>
			</div>
		</div>
		<?php
	}

	/* ---------------------------------------------------------------- switch */

	public static function mode(): string {
		$mode = (string) get_option( self::OPTION, 'off' );
		return in_array( $mode, array( 'on', 'preview' ), true ) ? $mode : 'off';
	}

	private static function allowed(): bool {
		$mode = self::mode();
		if ( 'off' === $mode ) return false;
		$admin = current_user_can( 'manage_options' );
		if ( 'preview' === $mode && ! $admin ) return false;
		// phpcs:ignore WordPress.Security.NonceVerification -- a read-only view switch for administrators.
		if ( $admin && isset( $_GET['vco_design'] ) && 'current' === $_GET['vco_design'] ) return false;
		return true;
	}

	/** Is this request drawing the new checkout? The page itself, or its refresh. */
	public static function active(): bool {
		if ( ! function_exists( 'is_checkout' ) || ! self::allowed() ) return false;
		if ( wp_doing_ajax() ) {
			// phpcs:ignore WordPress.Security.NonceVerification -- read-only marker; WooCommerce verified the request.
			return isset( $_POST['post_data'] ) && false !== strpos( (string) wp_unslash( $_POST['post_data'] ), self::MARKER );
		}
		if ( is_admin() || ! did_action( 'wp' ) ) return false;
		return is_checkout() && ( ! is_wc_endpoint_url() || self::is_thanks() );
	}

	/** The order received page after payment, drawn in the same style. */
	public static function is_thanks(): bool {
		return function_exists( 'is_wc_endpoint_url' ) && is_wc_endpoint_url( 'order-received' );
	}

	/* ------------------------------------------------------------------ page */

	public static function on_wp(): void {
		if ( ! self::active() ) return;

		// Blocksy wraps the checkout in its own columns unless told not to.
		$GLOBALS['ct_skip_checkout'] = true;

		add_filter( 'template_include', array( self::class, 'page_template' ), PHP_INT_MAX );
		add_action( 'wp_enqueue_scripts', array( self::class, 'enqueue' ), 99999 );
		remove_action( 'wp_head', 'wp_custom_css_cb', 101 );
		// The discount code and the notices have their own places on this page.
		remove_action( 'woocommerce_before_checkout_form', 'woocommerce_checkout_coupon_form', 10 );
		remove_action( 'woocommerce_before_checkout_form', 'woocommerce_output_all_notices', 10 );
	}

	/** The bare document: no theme header or footer; wp_head and wp_footer kept for the gateways. */
	public static function page_template( $template ) {
		// WooCommerce's "Coming soon" page is left alone.
		if ( is_string( $template ) && false !== strpos( $template, 'coming-soon' ) ) return $template;
		$ours = dirname( __DIR__ ) . '/templates/checkout-page.php';
		return is_file( $ours ) ? $ours : $template;
	}

	public static function enqueue(): void {
		// The theme's and page builder's styling is for the old page.
		foreach ( (array) wp_styles()->queue as $handle ) {
			if ( preg_match( '/^(?!elementor-(?:frontend|post-(?:6|393))$|widget-(?:form|image|heading)$|e-popup$|e-animation)(ct-|blocksy|elementor|e-|widget-|wp-block|global-styles|classic-theme|dapfforwc|dgwt|woo-variation)/', (string) $handle ) ) {
				wp_dequeue_style( $handle );
			}
		}
		foreach ( array( 'ct-scripts', 'ct-elementor-scripts' ) as $handle ) wp_dequeue_script( $handle );

		$dir = dirname( __DIR__ );
		$url = plugins_url( 'assets/', $dir . '/voltera-commerce.php' );
		$ver = static function ( string $file ) use ( $dir ): string {
			return is_file( "$dir/assets/$file" ) ? (string) filemtime( "$dir/assets/$file" ) : '1';
		};
		wp_enqueue_style( self::HANDLE, $url . 'checkout-experience.css', array(), $ver( 'checkout-experience.css' ) );
		$thanks = self::is_thanks();
		wp_enqueue_script( self::HANDLE, $url . 'checkout-experience.js', $thanks ? array( 'jquery' ) : array( 'jquery', 'wc-checkout' ), $ver( 'checkout-experience.js' ), true );
		if ( $thanks ) wp_enqueue_style( self::HANDLE . '-thanks', $url . 'thankyou.css', array( self::HANDLE ), $ver( 'thankyou.css' ) );
	}

	public static function body_class( $classes ) {
		if ( self::active() ) $classes[] = 'vco-checkout';
		return $classes;
	}

	public static function locate( $template, $name = '' ) {
		if ( ! in_array( $name, self::TEMPLATES, true ) || ! self::active() ) return $template;
		$ours = dirname( __DIR__ ) . '/templates/' . $name;
		return is_file( $ours ) ? $ours : $template;
	}

	public static function asset( string $file ): string {
		return plugins_url( 'assets/' . $file, dirname( __DIR__ ) . '/voltera-commerce.php' );
	}

	/** The storefront the shopper came from, else the configured one, else this site. */
	public static function store_url(): string {
		$url = '';
		try {
			if ( class_exists( 'NVM_Headless_Bridge' ) && method_exists( 'NVM_Headless_Bridge', 'nextjs_owns_traffic' ) && NVM_Headless_Bridge::nextjs_owns_traffic() ) $url = (string) NVM_Headless_Bridge::frontend_url();
			if ( class_exists( 'NVM_Storefront_Router' ) && method_exists( 'NVM_Storefront_Router', 'follow_handoff_origin' ) ) {
				$from = (string) NVM_Storefront_Router::follow_handoff_origin( '' );
				if ( '' !== $from ) $url = $from;
			}
			// The partner pages are reached without a checkout.
			if ( class_exists( 'Voltera_Partner_Pages' ) && '' !== Voltera_Partner_Pages::view() ) {
				$partner = Voltera_Partner_Pages::store_url();
				if ( '' !== $partner ) $url = $partner;
			}
		} catch ( \Throwable $error ) {
			$url = '';
		}
		return untrailingslashit( '' !== $url ? $url : home_url() );
	}

	/** Back to the cart, through the bridge's own return so the basket follows. */
	public static function cart_url(): string {
		if ( class_exists( 'Voltera_Partner_Pages' ) && '' !== Voltera_Partner_Pages::view() ) return self::store_url() . '/cart';
		return class_exists( 'NVM_Headless_Bridge' ) ? home_url( '/?nvm-cart-return=1&nvm-to=%2Fcart' ) : wc_get_cart_url();
	}

	/* ------------------------------------------------------------- fragments */

	public static function fragments( $fragments ) {
		if ( ! is_array( $fragments ) || ! self::active() ) return $fragments;
		try {
			ob_start();
			self::render_shipping();
			$fragments['#vco-shipping-methods'] = ob_get_clean();
			ob_start();
			self::render_free_shipping();
			$fragments['#vco-free-ship']    = ob_get_clean();
			$fragments['.vco-mobile-total'] = self::mobile_total();
			$fragments['.vco-cart-count']   = '<span class="vco-cart-count">' . (int) WC()->cart->get_cart_contents_count() . '</span>';
		} catch ( \Throwable $error ) {
			// A missing fragment must never stop the totals refreshing.
		}
		return $fragments;
	}

	public static function mobile_total(): string {
		return '<strong class="vco-mobile-total">' . wp_kses_post( wc_price( (float) WC()->cart->get_total( 'edit' ) ) ) . '</strong>';
	}

	public static function render_shipping(): void {
		$packages = WC()->shipping() ? WC()->shipping()->get_packages() : array();
		$chosen   = (array) ( WC()->session ? WC()->session->get( 'chosen_shipping_methods', array() ) : array() );
		echo '<div id="vco-shipping-methods" class="vco-shipping">';
		if ( ! $packages || ! array_filter( wp_list_pluck( $packages, 'rates' ) ) ) {
			echo '<p class="vco-shipping__empty">Enter your shipping address to see delivery options.</p></div>';
			return;
		}
		foreach ( $packages as $i => $package ) {
			$rates = $package['rates'];
			$pick  = $chosen[ $i ] ?? '';
			if ( ! isset( $rates[ $pick ] ) ) $pick = (string) key( $rates );
			echo '<ul class="vco-options" role="radiogroup" aria-label="Shipping method">';
			foreach ( $rates as $rate ) {
				$id      = $rate->get_id();
				$checked = $id === $pick;
				$cost    = (float) $rate->get_cost();
				$label   = trim( (string) preg_replace( '/\s*[\x{2013}\x{2014}-]\s*FREE$/u', '', $rate->get_label() ) );
				printf(
					'<li class="vco-option%1$s"><input type="radio" name="shipping_method[%2$d]" data-index="%2$d" id="%3$s" value="%4$s" class="shipping_method" %5$s /><label for="%3$s"><span class="vco-option__dot" aria-hidden="true"></span><span class="vco-option__text"><strong>%6$s</strong><small>%7$s</small></span><span class="vco-option__price">%8$s</span></label></li>',
					$checked ? ' is-selected' : '',
					(int) $i,
					esc_attr( 'shipping_method_' . $i . '_' . sanitize_title( $id ) ),
					esc_attr( $id ),
					checked( $checked, true, false ),
					esc_html( $label ),
					$cost > 0 ? '' : 'Your order qualifies',
					$cost > 0 ? wp_kses_post( wc_price( $cost ) ) : '<span class="vco-free">Free</span>'
				);
			}
			echo '</ul>';
		}
		echo '</div>';
	}

	/** The smallest free-shipping minimum set in WooCommerce's shipping zones. */
	private static function free_shipping_min(): float {
		$min = 0.0;
		foreach ( WC_Shipping_Zones::get_zones() as $zone ) {
			foreach ( $zone['shipping_methods'] as $method ) {
				if ( 'free_shipping' !== $method->id || 'yes' !== $method->enabled ) continue;
				$amount = (float) ( $method->min_amount ?? 0 );
				if ( $amount > 0 && ( 0.0 === $min || $amount < $min ) ) $min = $amount;
			}
		}
		return $min;
	}

	public static function render_free_shipping(): void {
		$min   = self::free_shipping_min();
		$total = self::qualifying_total();
		if ( $min <= 0 ) {
			echo '<div id="vco-free-ship" class="vco-freeship" hidden></div>';
			return;
		}
		$done = $total >= $min;
		$pct  = (int) round( min( 1, $total / $min ) * 100 );
		echo '<div id="vco-free-ship" class="vco-freeship' . ( $done ? ' is-unlocked' : '' ) . '"><div class="vco-freeship__head"><strong>';
		echo $done ? 'Free shipping unlocked' : wp_kses_post( 'You are ' . wc_price( $min - $total ) . ' away from free shipping!' );
		echo '</strong><span class="vco-freeship__figures">' . wp_kses_post( wc_price( $total ) . ' / ' . wc_price( $min ) ) . '</span></div>';
		echo '<div class="vco-freeship__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' . (int) $pct . '" aria-label="Progress to free shipping"><span style="width:' . (int) $pct . '%"></span></div></div>';
	}

	/* ----------------------------------------------------------------- lines */

	/** How one line of the order reads: free or not, a short note, and its price. */
	public static function line( array $item ): array {
		$paid    = (float) ( $item['line_subtotal'] ?? 0 );
		$product = wc_get_product( ! empty( $item['variation_id'] ) ? $item['variation_id'] : $item['product_id'] );
		$regular = $product ? (float) $product->get_price( 'edit' ) * (float) $item['quantity'] : 0.0;
		$gift    = ! empty( $item['vko_gift'] ) || ! empty( $item['vlo_gift'] ) || ! empty( $item['vtgr_gift'] ) || ! empty( $item['vgl_gift'] );
		$bogo    = ! empty( $item['wdr_free_product'] );
		$zero    = $paid < 0.005 && $regular > 0;
		$was     = $regular - $paid > 0.005 ? '<del>' . wc_price( $regular ) . '</del> ' : '';
		return array(
			'free'  => $zero,
			'note'  => $zero && $gift ? 'Free gift' : ( $zero && $bogo ? 'Buy 1, get 1 free' : '' ),
			'price' => $was . ( $zero ? 'FREE' : wc_price( $paid ) ),
		);
	}

	/**
	 * The kits in this cart, from the Voltera Kit & Bundle Offers plugin: each
	 * with its line keys (an item, then its free matches, the gift last), its
	 * total and what it saves. Empty when there are no kits.
	 */
	public static function kits(): array {
		if ( ! class_exists( 'Voltera_Kit_Offers' ) || ! is_callable( array( 'Voltera_Kit_Offers', 'cart_payload' ) ) || ! is_callable( array( 'Voltera_Kit_Offers', 'item_payload' ) ) ) return array();
		try {
			$kits = array();
			foreach ( (array) ( Voltera_Kit_Offers::cart_payload()['kits'] ?? array() ) as $kit ) {
				$kits[ (string) $kit['id'] ] = array( 'size' => (int) $kit['size'], 'percent' => (int) $kit['percent'], 'total' => 0.0, 'saved' => 0.0, 'free' => 0, 'gift' => false, 'keys' => array() );
			}
			if ( ! $kits ) return array();
			$paid = $free = $gift = array();
			foreach ( WC()->cart->get_cart() as $key => $item ) {
				$data = (array) Voltera_Kit_Offers::item_payload( $item );
				$id   = (string) ( $data['kit'] ?? '' );
				if ( ! isset( $kits[ $id ] ) ) continue;
				$product = (int) ( ! empty( $item['variation_id'] ) ? $item['variation_id'] : $item['product_id'] );
				if ( ! empty( $data['gift'] ) ) {
					$gift[ $id ][]      = $key;
					$kits[ $id ]['gift'] = true;
				} elseif ( ! empty( $item['wdr_free_product'] ) ) {
					$free[ $id ][ $product ][] = $key;
					$kits[ $id ]['free']      += (int) $item['quantity'];
				} else {
					$paid[ $id ][ $key ]   = $product;
					$line                  = (float) ( $item['line_subtotal'] ?? 0 );
					$kits[ $id ]['total'] += $line;
					if ( isset( $data['base'] ) ) $kits[ $id ]['saved'] += max( 0, (float) $data['base'] * (int) $item['quantity'] - $line );
				}
			}
			foreach ( $kits as $id => $kit ) {
				$keys = array();
				foreach ( $paid[ $id ] ?? array() as $key => $product ) {
					$keys[] = $key;
					foreach ( $free[ $id ][ $product ] ?? array() as $match ) $keys[] = $match;
					unset( $free[ $id ][ $product ] );
				}
				foreach ( $free[ $id ] ?? array() as $rest ) $keys = array_merge( $keys, $rest );
				$kits[ $id ]['keys'] = array_merge( $keys, $gift[ $id ] ?? array() );
			}
			return array_filter( $kits, static fn ( $kit ) => (bool) $kit['keys'] );
		} catch ( \Throwable $error ) {
			return array(); // The items are still listed, one by one.
		}
	}

	/** A billing field the way this layout prints it. */
	public static function field( string $key, array $args, $value ): void {
		$half  = array( 'billing_first_name', 'billing_last_name' );
		$third = array( 'billing_city', 'billing_state', 'billing_postcode' );
		$class = array_diff( (array) ( $args['class'] ?? array() ), array( 'form-row-first', 'form-row-last', 'form-row-wide' ) );
		$class[] = in_array( $key, $half, true ) ? 'vco-col-6' : ( in_array( $key, $third, true ) ? 'vco-col-4' : 'vco-col-12' );
		$args['class']       = $class;
		$args['clear']       = false;
		$args['placeholder'] = ! empty( $args['placeholder'] ) ? $args['placeholder'] : (string) ( $args['label'] ?? '' );
		woocommerce_form_field( $key, $args, $value );
	}

	/* ------------------------------------------------------------ admin page */

	public static function menu(): void {
		add_submenu_page( 'woocommerce', 'Checkout experience', 'Checkout experience', 'manage_options', 'voltera-checkout-experience', array( self::class, 'page' ) );
	}

	public static function page(): void {
		$mode = self::mode();
		echo '<div class="wrap"><h1>Checkout experience</h1><p>The one-page checkout layout. It changes how the checkout looks, never what it charges.</p>';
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
		wp_safe_redirect( admin_url( 'admin.php?page=voltera-checkout-experience' ) );
		exit;
	}
}

Voltera_Checkout_Experience::boot();
