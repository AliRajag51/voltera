<?php
// Stand-in for the card plugin: same hooks, order and signature check as 12.28.1.
class T_Maef { function __construct() { add_action( 'wp_loaded', array( $this, 'start' ), 1 ); if ( ! isset( $_SERVER['HTTP_X_T_NOMAEF'] ) ) add_action( 'template_redirect', array( $this, 'maybe_handle_parent_return' ), 1 ); }
	function start() { if ( empty( $_POST['maef_start_checkout'] ) ) return; echo 'CARD STARTED'; exit; }
	function maybe_handle_parent_return() { if ( empty( $_GET['maef_complete'] ) || empty( $_GET['sig'] ) ) return;
		$j = base64_decode( urldecode( $_GET['maef_complete'] ) ); if ( ! hash_equals( hash_hmac( 'sha256', $j, 'parentsecret' ), $_GET['sig'] ) ) { echo 'CARD BAD'; exit; }
		$o = wc_get_order( json_decode( $j, true )['id'] ); $o->payment_complete( 'T1' ); wp_safe_redirect( $o->get_checkout_order_received_url() ); exit; } }
add_filter( 'pre_option_maef_child_settings', static fn() => array( 'parent_urls' => "https://pay.example.test| parentsecret \n", 'gateway_mode' => 1 ) );
add_action( 'plugins_loaded', static function () { $GLOBALS['maef_child_instance'] = new T_Maef(); } );
add_action( 'wc_ajax_wc_zelle_confirm_order', static function () { echo 'ZELLE CONFIRMED'; exit; } );
add_action( 'wc_ajax_nopriv_wc_zelle_confirm_order', static function () { echo 'ZELLE CONFIRMED'; exit; } );
add_action( 'init', static function () { if ( ! isset( $_GET['t_order'] ) ) return;
	$o = wc_create_order(); $f = new WC_Order_Item_Fee(); $f->set_name( 'x' ); $f->set_total( 10 ); $o->add_item( $f ); $o->set_billing_country( 'US' ); $o->set_billing_email( 'a@b.co' ); $o->set_payment_method( $_GET['t_order'] ); $o->calculate_totals();
	if ( isset( $_GET['old'] ) ) $o->set_date_created( time() - 3 * 3600 ); $o->set_status( $_GET['st'] ?? 'pending' ); $o->save();
	echo wp_json_encode( array( 'id' => $o->get_id(), 'key' => $o->get_order_key(), 'pay' => $o->get_checkout_payment_url(), 'got' => $o->get_checkout_order_received_url(), 'st' => $o->get_status() ) ); exit; }, 300 );
add_action( 'init', static function () { if ( isset( $_GET['t_status'] ) ) { echo wc_get_order( (int) $_GET['t_status'] )->get_status(); exit; } }, 300 );
