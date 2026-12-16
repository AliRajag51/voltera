/*
 * Voltera one-page checkout (modules/checkout-experience.php).
 *
 * Presentation only: payment, totals, coupons and validation are WooCommerce's.
 * This moves the summary on small screens, applies discount codes through
 * WooCommerce's own request, and never leaves the page stuck if a refresh fails.
 */
(function ($) {
	'use strict';

	var $body = $(document.body);
	var $form = $('form.checkout');
	var mobile = window.matchMedia('(max-width: 999px)');

	/* The chat bubble sits on top of the form on phones, so it is hidden there. */
	if (window.matchMedia('(max-width: 767px)').matches) {
		var tawk = window.Tawk_API = window.Tawk_API || {};
		var hide = function () { try { if (typeof tawk.hideWidget === 'function') tawk.hideWidget(); } catch (e) { /* chat only */ } };
		var before = tawk.onLoad;
		tawk.onLoad = function () { if (typeof before === 'function') before.apply(this, arguments); hide(); };
		hide();
	}

	/* Header, as on the storefront: hides on the way down, returns on the way up. */
	var head = document.querySelector('[data-vco-head]');
	if (head) {
		var lastY = window.scrollY;
		window.addEventListener('scroll', function () {
			var y = Math.max(0, window.scrollY);
			if (y < 10) { head.classList.remove('is-hidden'); lastY = y; return; }
			if (Math.abs(y - lastY) < 4) return;
			head.classList.toggle('is-hidden', y > lastY);
			lastY = y;
		}, { passive: true });
	}
	var shop = document.querySelector('[data-vco-shop]');
	if (shop) {
		var shopButton = shop.querySelector('button');
		var shopTimer;
		var openShop = function (open) { shop.classList.toggle('is-open', open); shopButton.setAttribute('aria-expanded', open ? 'true' : 'false'); };
		shop.addEventListener('mouseenter', function () { window.clearTimeout(shopTimer); openShop(true); });
		shop.addEventListener('mouseleave', function () { shopTimer = window.setTimeout(function () { openShop(false); }, 140); });
		shopButton.addEventListener('click', function () { openShop(!shop.classList.contains('is-open')); });
		shop.addEventListener('focusout', function (e) { if (!shop.contains(e.relatedTarget)) openShop(false); });
		shop.addEventListener('keydown', function (e) { if (e.key === 'Escape') { openShop(false); shopButton.focus(); } });
		document.addEventListener('pointerdown', function (e) { if (!shop.contains(e.target)) openShop(false); });
	}
	var drawer = document.getElementById('vco-side-menu');
	var burger = document.querySelector('[data-vco-menu-open]');
	if (drawer && burger) {
		var openMenu = function (open) {
			drawer.hidden = !open;
			burger.setAttribute('aria-expanded', open ? 'true' : 'false');
			document.documentElement.style.overflow = open ? 'hidden' : '';
			(open ? drawer.querySelector('button') : burger).focus();
		};
		burger.addEventListener('click', function () { openMenu(true); });
		drawer.querySelectorAll('[data-vco-menu-close]').forEach(function (el) { el.addEventListener('click', function () { openMenu(false); }); });
		drawer.addEventListener('keydown', function (e) { if (e.key === 'Escape') openMenu(false); });
	}

	/* Summary: sidebar on desktop, folded bar on mobile. */
	function placeSummary() {
		var summary = document.getElementById('vco-summary');
		var slot = document.querySelector('[data-vco-summary-slot="' + (mobile.matches ? 'mobile' : 'desktop') + '"]');
		if (summary && slot && summary.parentNode !== slot) slot.appendChild(summary);
	}
	placeSummary();
	if (mobile.addEventListener) mobile.addEventListener('change', placeSummary);
	else if (mobile.addListener) mobile.addListener(placeSummary);

	/* Loading shimmer. */
	$body.on('update_checkout', function () { $body.addClass('vco-updating'); });
	$body.on('updated_checkout checkout_error', function () { $body.removeClass('vco-updating'); });

	/* A refresh that fails must not leave the payment block grey for good. */
	var retried = false;
	function isRefresh(settings) {
		return !!(settings && settings.url && String(settings.url).indexOf('update_order_review') !== -1);
	}
	$(document).ajaxError(function (e, xhr, settings) {
		if (!isRefresh(settings) || xhr.statusText === 'abort') return;
		$('.woocommerce-checkout-payment, .woocommerce-checkout-review-order-table').unblock();
		$body.removeClass('vco-updating');
		if (retried) return;
		retried = true;
		window.setTimeout(function () { $body.trigger('update_checkout'); }, 4000);
	});
	$body.on('updated_checkout', function () { retried = false; });

	/* Discount code: WooCommerce's own apply_coupon request. */
	var coupon = null;
	$body.on('update_checkout', function () {
		var $input = $('#vco-coupon-code');
		if ($input.length) coupon = { value: $input.val(), msg: $('#vco-coupon-message').text(), cls: $('#vco-coupon-message').attr('class') };
	});
	$body.on('updated_checkout', function () {
		if (!coupon) return;
		$('#vco-coupon-code').val(coupon.value);
		if (coupon.msg) $('#vco-coupon-message').attr('class', coupon.cls).text(coupon.msg);
		coupon = null;
	});
	function say(text, ok) {
		$('#vco-coupon-message').attr('class', 'vco-coupon__msg ' + (ok ? 'success' : 'error')).text(text);
	}
	$(document).on('keydown', '#vco-coupon-code', function (e) {
		if (e.key === 'Enter') { e.preventDefault(); $('#vco-apply-coupon').trigger('click'); }
	});
	$(document).on('click', '#vco-apply-coupon', function () {
		var $button = $(this);
		var code = $.trim($('#vco-coupon-code').val());
		var params = window.wc_checkout_params;
		if (!params || $button.prop('disabled')) return;
		if (!code) { say('Please enter a discount code.', false); return; }
		$button.prop('disabled', true);
		$.post(params.wc_ajax_url.toString().replace('%%endpoint%%', 'apply_coupon'), {
			security: params.apply_coupon_nonce,
			coupon_code: code,
			billing_email: $('#billing_email').val()
		}).done(function (html) {
			var $answer = $('<div>').html(html);
			var text = $.trim($answer.text()).replace(/\s+/g, ' ');
			var ok = !$answer.find('.woocommerce-error, .is-error').length;
			if (ok) $('#vco-coupon-code').val('');
			say(text || (ok ? 'Discount code applied.' : 'That code could not be applied.'), ok);
			$body.trigger('applied_coupon_in_checkout', [code]);
			$body.trigger('update_checkout', { update_shipping_method: false });
		}).fail(function () {
			say('That code could not be checked. Please try again.', false);
		}).always(function () { $button.prop('disabled', false); });
	});

	/* Shipping option highlight. */
	$(document).on('change', '.vco-option input.shipping_method', function () {
		$(this).closest('.vco-options').find('.vco-option').removeClass('is-selected');
		$(this).closest('.vco-option').addClass('is-selected');
	});

	/* Empty fields show their label inside; it lifts once filled. */
	function placeholders() {
		$('.vco .woocommerce-shipping-fields__field-wrapper .form-row, .vco .vco-fields .form-row').each(function () {
			var $input = $(this).find('input.input-text').first();
			if (!$input.length || $input.attr('placeholder')) return;
			var text = $.trim($(this).children('label').clone().children('.required, .optional').remove().end().text());
			if (text) $input.attr('placeholder', text);
		});
	}
	placeholders();
	$body.on('updated_checkout country_to_state_changed', placeholders);

	/* Promo dots. */
	var track = document.querySelector('.vco-promos__track');
	if (track) {
		track.addEventListener('scroll', function () {
			var card = track.firstElementChild;
			if (!card) return;
			var now = Math.round(track.scrollLeft / (card.getBoundingClientRect().width + 12));
			document.querySelectorAll('.vco-dots span').forEach(function (dot, i) { dot.classList.toggle('is-on', i === now); });
		}, { passive: true });
	}

	/* WooCommerce's error notice goes in the form column, not across the page. */
	$body.on('checkout_error', function () {
		var $main = $('.vco-main').first();
		if ($main.length) $form.children('.woocommerce-NoticeGroup').prependTo($main);
	});

	/*
	 * The ads agency's add_shipping_info and add_payment_info. Their own plugin
	 * sends begin_checkout (with the items, reused here) and purchase, but not
	 * these two. Each goes once: when the shopper chooses, or else with the order.
	 * Nothing here can stop a checkout.
	 */
	var agencySent = {};
	function agencyEvent(name, detail) {
		try {
			if (agencySent[name]) return;
			var layer = window.dataLayer = window.dataLayer || [];
			var begun;
			for (var i = 0; i < layer.length; i++) {
				if (layer[i] && layer[i].event === 'begin_checkout_stape') begun = layer[i].ecommerce;
			}
			if (!begun) return;
			agencySent[name] = true;
			var id = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
			layer.push({ ecommerce: null });
			layer.push({ event: name + '_stape', event_id: id, ecommerce: $.extend({ currency: begun.currency, value: begun.value }, detail, { items: begun.items }) });
		} catch (e) { /* analytics only */ }
	}
	function shippingInfo() {
		try {
			var $rate = $form.find('input.shipping_method:checked, input.shipping_method[type="hidden"]').first();
			if ($rate.length) agencyEvent('add_shipping_info', { shipping_tier: $.trim($rate.closest('.vco-option').find('.vco-option__text strong').text()) });
		} catch (e) { /* analytics only */ }
	}
	function paymentInfo() {
		try {
			var method = $form.find('input[name="payment_method"]:checked').val();
			if (method) agencyEvent('add_payment_info', { payment_type: method });
		} catch (e) { /* analytics only */ }
	}
	// Only a person's own click counts; scripts also change these fields.
	$form.on('change', 'input.shipping_method', function (e) { if (e.originalEvent) shippingInfo(); });
	$form.on('change', 'input[name="payment_method"]', function (e) { if (e.originalEvent) paymentInfo(); });
	$form.on('click', '#place_order', function () { shippingInfo(); paymentInfo(); });
})(jQuery);
