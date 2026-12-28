<?php
/** Run by run.sh through WP-CLI. Each case is a new customer with a real cart and a real WooCommerce checkout. */
$pass = 0;
$fail = 0;
$check = function ( $what, $got, $want ) use ( &$pass, &$fail ) {
	$ok = is_float( $want ) || is_int( $want ) ? abs( (float) $got - $want ) < 0.005 : $got === $want;
	$ok ? $pass++ : $fail++;
	echo ( $ok ? '  ok   ' : '  FAIL ' ) . $what . ( $ok ? '' : ': expected ' . wp_json_encode( $want ) . ' got ' . wp_json_encode( $got ) ) . "\n";
};
$F = 'Voltera_Storefront_Fixes';

update_option( 'woocommerce_enable_guest_checkout', 'yes' );
update_option( 'woocommerce_enable_checkout_login_reminder', 'no' );
$product = function ( $price ) {
	$p = new WC_Product_Simple();
	$p->set_name( "Vial $price" );
	$p->set_regular_price( (string) $price );
	$p->set_virtual( true );
	return $p->save();
};
$p60  = $product( 60 );
$p120 = $product( 120 );

$entry = function ( $user, $type, $action, $amount, $object = 0 ) {
	$e = new \ACFWF\Models\Objects\Store_Credit_Entry();
	$e->set_prop( 'user_id', $user );
	$e->set_prop( 'type', $type );
	$e->set_prop( 'action', $action );
	$e->set_prop( 'amount', (float) $amount );
	$e->set_prop( 'object_id', $object );
	$id = $e->save();
	if ( is_wp_error( $id ) ) echo '  entry error: ' . $id->get_error_message() . "\n";
	return $id;
};
$customer = function ( $promo, $owed ) use ( $entry ) {
	update_option( 'voltera_signup_credit', $promo ? 'on' : 'off' );
	$id = wp_insert_user( array( 'user_login' => uniqid( 'c' ), 'user_email' => uniqid( 'c' ) . '@example.invalid', 'user_pass' => 'x', 'role' => 'customer' ) );
	if ( $owed ) $entry( $id, 'increase', 'admin_increase', $owed, 1 );
	return $id;
};
$sign_in = function ( $user ) {
	wp_set_current_user( $user );
	WC()->session  = null;
	WC()->cart     = null;
	WC()->customer = null;
	wc_load_cart();
	WC()->cart->empty_cart();
	WC()->session->set( 'acfw_store_credits_coupon_discount', null );
	wc_clear_notices();
};
$fill = function ( ...$ids ) {
	WC()->cart->empty_cart();
	foreach ( $ids as $id ) WC()->cart->add_to_cart( $id );
	WC()->cart->calculate_totals();
};
$balance = fn ( $u ) => (float) ACFWF()->Store_Credits_Calculate->get_customer_balance( $u, true );
$redeem  = fn ( $u ) => ACFWF()->Store_Credits_Checkout->redeem_store_credits( $u, $balance( $u ) );
$total   = fn () => (float) WC()->cart->get_total( 'edit' );
$kinds   = function ( $u ) {
	$m = new ReflectionMethod( 'Voltera_Storefront_Fixes', 'credit_kinds' );
	$m->setAccessible( true );
	return $m->invoke( null, $u );
};
$order = function ( $u ) {
	$c  = WC()->checkout();
	$d  = array( 'payment_method' => 'cod', 'billing_email' => get_userdata( $u )->user_email, 'billing_first_name' => 'T', 'billing_last_name' => 'B', 'billing_country' => 'US', 'shipping_method' => array() );
	$id = $c->create_order( $d );
	if ( is_wp_error( $id ) ) { echo '  order error: ' . $id->get_error_message() . "\n"; return 0; }
	do_action( 'woocommerce_checkout_order_processed', $id, $d, wc_get_order( $id ) );
	return $id;
};
$expire = function ( $u ) {
	$all = get_option( 'voltera_credit_campaigns' );
	$all[ "signup-$u" ]['expires_at'] = time() - 1;
	update_option( 'voltera_credit_campaigns', $all, false );
};
$run_expiry = fn ( $u ) => Voltera_Storefront_Fixes::expire_campaign( "signup-$u" );

echo "1. Owed credit only, small order\n";
$u = $customer( 0, 40 ); $sign_in( $u ); $fill( $p60 );
$check( 'accepted', $redeem( $u ), true );
$check( 'total 60 - 40', $total(), 20 );
$o = $order( $u );
$check( 'order total', wc_get_order( $o )->get_total(), 20 );
$check( 'balance spent', $balance( $u ), 0 );
$check( 'balance back on cancel', ( function () use ( $o, $u, $balance ) { wc_get_order( $o )->update_status( 'cancelled' ); return $balance( $u ); } )(), 40 );

echo "2. Promo credit only\n";
$u = $customer( 25, 0 ); $sign_in( $u ); $fill( $p60 );
$check( 'signup gave 25 promo', $kinds( $u ), array( 'promo' => 25.0, 'owed' => 0.0 ) );
$r = $redeem( $u );
$check( 'refused under 100', is_wp_error( $r ) ? $r->get_error_code() : $r, 'voltera_store_credit_minimum' );
$check( 'full price', $total(), 60 );
$fill( $p120 );
$check( 'accepted at 120', $redeem( $u ), true );
$check( 'total 120 - 25', $total(), 95 );

echo "3. Both kinds, small order\n";
$u = $customer( 25, 40 ); $sign_in( $u ); $fill( $p60 );
$check( 'accepted', $redeem( $u ), true );
$check( 'only the owed 40 used', $total(), 20 );
$note = $F::credit_minimum_in_box( array( '.acfw-store-credit-user-balance' => '<p>Balance</p>' ) )['.acfw-store-credit-user-balance'];
$check( 'note names both kinds', false !== strpos( $note, '$25.00</strong> promo' ) && false !== strpos( $note, '$40.00</strong> has no minimum' ), true );
$small = $order( $u );
$check( 'promo untouched after order', $kinds( $u ), array( 'promo' => 25.0, 'owed' => 0.0 ) );
$expire( $u ); $run_expiry( $u );
$check( 'promo removed at expiry', $balance( $u ), 0 );
wc_get_order( $small )->update_status( 'cancelled' );
$check( 'owed 40 back after expiry', $balance( $u ), 40 );

echo "4. Both kinds, large order, then expiry\n";
$u = $customer( 25, 40 ); $sign_in( $u ); $fill( $p120 );
$redeem( $u );
$check( 'all 65 used', $total(), 55 );
$big = $order( $u );
$check( 'balance 0', $balance( $u ), 0 );
$expire( $u ); $run_expiry( $u );
wc_get_order( $big )->update_status( 'cancelled' );
$check( 'cancelled later: owed 40 back, ended promo is not', $balance( $u ), 40 );

echo "5. Large order spends promo first\n";
$u = $customer( 25, 100 ); $sign_in( $u ); $fill( $p120 );
$redeem( $u ); $o = $order( $u );
$check( '5 left, all owed', $kinds( $u ), array( 'promo' => 0.0, 'owed' => 5.0 ) );
wc_get_order( $o )->update_status( 'cancelled' );
$check( 'cancel restores both kinds', $kinds( $u ), array( 'promo' => 25.0, 'owed' => 100.0 ) );

echo "6. Promo spent, then an order refunded as credit\n";
$u = $customer( 25, 0 ); $sign_in( $u ); $fill( $p120 );
$redeem( $u ); $o = $order( $u );
$entry( $u, 'increase', 'refund', 30, $o );
$check( 'refund is owed', $kinds( $u ), array( 'promo' => 0.0, 'owed' => 30.0 ) );
$expire( $u ); $run_expiry( $u );
$check( 'expiry leaves the refund', $balance( $u ), 30 );

echo "7. Refund of the credit used on an order\n";
$u = $customer( 25, 0 ); $sign_in( $u ); $fill( $p120 );
$redeem( $u ); $o = $order( $u );
$e = $entry( $u, 'increase', 'refund', 25, $o );
$x = wc_get_order( $o ); $x->add_meta_data( 'acfw_refund_store_credit_discount_entry_id', $e ); $x->save();
$check( 'returns as promo', $kinds( $u ), array( 'promo' => 25.0, 'owed' => 0.0 ) );

echo "8. Cart changes after credit is applied\n";
$u = $customer( 25, 10 ); $sign_in( $u ); $fill( $p120, $p60 );
$redeem( $u );
$check( '180 - 35', $total(), 145 );
foreach ( WC()->cart->get_cart() as $k => $i ) if ( $i['product_id'] === $p120 ) WC()->cart->remove_cart_item( $k );
WC()->cart->calculate_totals();
$check( 'lowered to owed 10', $total(), 50 );
$o = $order( $u );
$check( 'charged 10, promo kept', $kinds( $u ), array( 'promo' => 25.0, 'owed' => 0.0 ) );
$u = $customer( 25, 0 ); $sign_in( $u ); $fill( $p120, $p60 );
$redeem( $u );
foreach ( WC()->cart->get_cart() as $k => $i ) if ( $i['product_id'] === $p120 ) WC()->cart->remove_cart_item( $k );
WC()->cart->calculate_totals();
$check( 'promo only: taken off', $total(), 60 );

echo "9. Campaign over, job not run yet\n";
$u = $customer( 25, 40 ); $sign_in( $u ); $expire( $u ); $fill( $p120 );
$redeem( $u );
$check( 'only owed 40 used', $total(), 80 );
$order( $u ); $run_expiry( $u );
$check( 'nothing left', $balance( $u ), 0 );
$u = $customer( 25, 0 ); $sign_in( $u ); $expire( $u ); $fill( $p120 );
$r = $redeem( $u );
$check( 'promo only: refused', is_wp_error( $r ) ? $r->get_error_code() : $r, 'voltera_store_credit_campaign_ended' );

echo "10. Credit added after the promo was spent\n";
$u = $customer( 25, 0 ); $sign_in( $u ); $fill( $p120 ); $redeem( $u ); $order( $u );
$entry( $u, 'increase', 'admin_increase', 50, 1 );
$sign_in( $u ); $fill( $p60 );
$check( 'usable on a small order', $redeem( $u ), true );
$check( '60 - 50', $total(), 10 );
$expire( $u ); $run_expiry( $u );
$check( 'expiry leaves all 50', $balance( $u ), 50 );

echo "11. Payment page of an unpaid order\n";
$u = $customer( 25, 10 ); $sign_in( $u ); $fill( $p60 ); $o = $order( $u );
$_POST = array( 'order_id' => $o, 'amount' => '35' );
$F::cap_order_pay();
$check( 'small order capped to owed', (float) $_POST['amount'], 10 );
$fill( $p120 ); $o = $order( $u );
$_POST = array( 'order_id' => $o, 'amount' => '35' );
$F::cap_order_pay();
$check( 'large order not capped', (float) $_POST['amount'], 35 );
$_POST = array();

echo "12. Account data\n";
$u   = $customer( 25, 40 );
$req = new WP_REST_Request( 'GET', '/nvm/v1/me' );
$res = $F::add_store_credit( new WP_REST_Response( array( 'user' => array( 'id' => $u ) ) ), null, $req )->get_data()['user'];
$check( 'total', $res['store_credit'], 65 );
$check( 'promo part', $res['store_credit_promo'], 25 );
$check( 'end date in 31 days', abs( $res['store_credit_promo_expires'] - time() - 31 * DAY_IN_SECONDS ) < 60, true );

echo "13. Staff add and remove each kind\n";
require_once WP_PLUGIN_DIR . '/voltera-commerce/modules/credit-admin.php';
$A      = 'Voltera_Credit_Admin';
$fields = fn ( $u ) => array_slice( $F::credit_fields( $u ), 0, 2 );
$ends   = wp_date( 'Y-m-d', time() + 10 * DAY_IN_SECONDS );
$staff  = fn ( $u, $do, $kind, $amount, $more = array() ) => $A::apply( $u, array( 'do' => $do, 'kind' => $kind, 'amount' => (string) $amount ) + $more );
$expire_staff = function ( $u ) {
	$all = get_option( 'voltera_credit_campaigns' );
	$key = get_user_meta( $u, '_voltera_credit_campaign', true );
	$all[ $key ]['expires_at'] = time() - 1;
	update_option( 'voltera_credit_campaigns', $all, false );
	Voltera_Storefront_Fixes::expire_campaign( $key );
};
$u = $customer( 0, 0 );
$staff( $u, 'add', 'owed', 30 );
$check( 'owed added', $fields( $u ), array( 'promo' => 0.0, 'owed' => 30.0 ) );
$staff( $u, 'add', 'promo', 20, array( 'ends' => $ends ) );
$check( 'promo added beside it', $fields( $u ), array( 'promo' => 20.0, 'owed' => 30.0 ) );
$check( 'ends 11:59 PM on the chosen day', wp_date( 'Y-m-d H:i', $F::credit_fields( $u )['expires'] ), "$ends 23:59" );
$check( 'expiry job booked', (bool) as_next_scheduled_action( 'voltera_expire_credit_campaign', array( "staff-$u" ) ), true );
$staff( $u, 'remove', 'owed', 10 );
$check( 'removing owed leaves promo', $fields( $u ), array( 'promo' => 20.0, 'owed' => 20.0 ) );
$staff( $u, 'remove', 'promo', 5 );
$check( 'removing promo leaves owed', $fields( $u ), array( 'promo' => 15.0, 'owed' => 20.0 ) );
$check( 'cannot remove more than there is', is_wp_error( $staff( $u, 'remove', 'promo', 16 ) ), true );
$sign_in( $u ); $fill( $p60 ); $redeem( $u );
$check( 'small order uses only owed', $total(), 40 );
$fill( $p120 ); $redeem( $u );
$check( 'large order uses both', $total(), 85 );
$expire_staff( $u );
$check( 'expiry leaves owed', $balance( $u ), 20 );
$check( 'finished campaign cleaned up', isset( get_option( 'voltera_credit_campaigns' )[ "staff-$u" ] ), false );

echo "14. Promo added to welcome credit, after some was spent\n";
$u = $customer( 25, 40 ); $sign_in( $u ); $fill( $p60, $p60 ); $redeem( $u ); $o = $order( $u );
$check( 'all 65 spent', $balance( $u ), 0 );
$staff( $u, 'add', 'promo', 25, array( 'ends' => $ends ) );
$check( 'new 25 is promo', $fields( $u ), array( 'promo' => 25.0, 'owed' => 0.0 ) );
wc_get_order( $o )->update_status( 'cancelled' );
$check( 'cancel restores both kinds', $fields( $u ), array( 'promo' => 50.0, 'owed' => 40.0 ) );
$expire_staff( $u );
$check( 'expiry takes only promo', $balance( $u ), 40 );

echo "15. New promo after an earlier one ended\n";
$u = $customer( 25, 40 ); $sign_in( $u ); $fill( $p120 ); $redeem( $u ); $o = $order( $u );
$expire( $u ); $run_expiry( $u );
$staff( $u, 'add', 'promo', 15, array( 'ends' => $ends ) );
$check( 'new promo stands alone', $fields( $u ), array( 'promo' => 15.0, 'owed' => 0.0 ) );
wc_get_order( $o )->update_status( 'cancelled' );
$check( 'old order cancelled: owed back, old promo gone, new kept', $fields( $u ), array( 'promo' => 15.0, 'owed' => 40.0 ) );

echo "16. Customers of a shared campaign\n";
$a = $customer( 0, 0 ); $b = $customer( 0, 0 );
$all = get_option( 'voltera_credit_campaigns', array() );
$all['shared'] = array( 'amount' => 25.0, 'loaded_at' => time() - 5, 'expires_at' => time() + 3600, 'label' => 'Shared' );
update_option( 'voltera_credit_campaigns', $all, false );
foreach ( array( $a, $b ) as $x ) {
	$entry( $x, 'increase', 'admin_increase', 25, 1 );
	update_user_meta( $x, '_voltera_credit_campaign', 'shared' );
	update_user_meta( $x, '_voltera_credit_campaign_status', 'active' );
}
$staff( $a, 'add', 'promo', 10, array( 'ends' => $ends ) );
$check( 'topped up customer has 35 promo', $fields( $a ), array( 'promo' => 35.0, 'owed' => 0.0 ) );
$check( 'other customer unchanged', $fields( $b ), array( 'promo' => 25.0, 'owed' => 0.0 ) );
$check( 'shared campaign unchanged', get_option( 'voltera_credit_campaigns' )['shared'], $all['shared'] );

echo "17. Wrong input is refused\n";
$u = $customer( 0, 0 );
foreach ( array( 'zero' => array( 'owed', 0 ), 'negative' => array( 'owed', -5 ), 'text' => array( 'owed', 'abc' ), 'too much' => array( 'owed', 5001 ), 'no kind' => array( '', 5 ), 'promo without date' => array( 'promo', 5 ) ) as $what => $x ) {
	$check( $what, is_wp_error( $staff( $u, 'add', $x[0], $x[1] ) ), true );
}
$check( 'past date', is_wp_error( $staff( $u, 'add', 'promo', 5, array( 'ends' => '2020-01-01' ) ) ), true );
$check( 'impossible date', is_wp_error( $staff( $u, 'add', 'promo', 5, array( 'ends' => '2027-02-31' ) ) ), true );
$check( 'nothing added', $balance( $u ), 0 );

echo "18. The screen\n";
$u = $customer( 25, 40 );
wp_update_user( array( 'ID' => $u, 'display_name' => '<b>Ann</b> & Co' ) );
global $wpdb;
$wpdb->update( $wpdb->users, array( 'display_name' => '<script>x</script>' ), array( 'ID' => $u ) ); clean_user_cache( $u );
$show = function ( $args ) use ( $A ) { $_GET = $args; ob_start(); $A::page(); $_GET = array(); return ob_get_clean(); };
wp_set_current_user( $u );
$check( 'a customer sees nothing', $show( array() ), '' );
wp_set_current_user( 1 );
$html = $show( array() );
$check( 'list shows both amounts', false !== strpos( $html, '<td>$25.00</td>' ) && false !== strpos( $html, '<td>$40.00</td>' ), true );
$check( 'names are escaped', false === strpos( $html, '<script>x' ), true );
$html = $show( array( 'customer' => $u ) );
$check( 'customer page has two fields', false !== strpos( $html, 'Promo credit</h2>' ) && false !== strpos( $html, 'Owed credit</h2>' ), true );
$z = $customer( 0, 0 );
$check( 'search finds a customer without credit', $A::find( get_userdata( $z )->user_email, 1 ), array( array( $z ), 1 ) );

echo "== $pass passed, $fail failed\n";
if ( $fail ) exit( 1 );
