<?php
$_SERVER['REMOTE_ADDR'] = '8.8.8.8';
$GLOBALS['t_k'] = isset( $_SERVER['HTTP_X_T_KILL'] ); if ( $GLOBALS['t_k'] ) define( 'PRA_KILL_SWITCH', true ); header( 'X-T: k=' . (int) $GLOBALS['t_k'] . ' const=' . (int) defined( 'PRA_KILL_SWITCH' ) . ' opc=' . ini_get( 'opcache.enable' ) . '/' . ini_get( 'opcache.enable_file_override' ) . ' ov=' . getmypid() );
final class NVM_Headless_Bridge { public static function secret() { return str_repeat( 'k', 40 ); } }
foreach ( array( 'pra_service_url'=>'https://mock.prismpro.io','pra_site_id'=>'00000000-0000-0000-0000-000000000001','pra_site_key'=>'pra_k_'.str_repeat('a',48),'pra_site_slug'=>'t','pra_paired_at'=>'2026-01-01','nvm_bridge_frontend_url'=>'https://www.example.test','pra_ingress'=>array('adapter'=>'direct','version'=>1,'source'=>'remote_addr','verified'=>true,'evidence'=>'test','trusted_cidrs'=>array()) ) as $k=>$v ) add_filter( "pre_option_$k", static fn() => $v );
add_filter( 'pre_http_request', static function ( $r, $a, $url ) {
	if ( false === strpos( $url, 'mock.prismpro.io' ) ) return $r;
	if ( false !== $r ) return $r;
	static $n = 0; $n++; if ( ! headers_sent() ) header( 'X-Calls: ' . $n );
	$o = $_SERVER['HTTP_X_T_OUT'] ?? '';
	if ( 'slow' === $o ) sleep( (int) $a['timeout'] );
	if ( '500' === $o ) return array( 'headers'=>array(),'body'=>'','response'=>array('code'=>502,'message'=>'x'),'cookies'=>array(),'filename'=>null );
	if ( '' !== $o && ( 'flaky' !== $o || 1 === $n ) ) return new WP_Error( 'http_request_failed', 'timeout' );
	$b = array();
	if ( strpos( $url, '/purchase' ) ) $b = array( 'allow' => ! isset( $_SERVER['HTTP_X_T_NOSHIP'] ) );
	if ( strpos( $url, '/decision' ) ) $b = array( 'decision'=>'allow','allow'=>true,'session_max_age'=>86400 );
	elseif ( strpos( $url, '/browser' ) ) $b = array( 'kind'=>'page','html'=>'<h1>MOCK ENTRANCE</h1> sent:' . htmlspecialchars( (string) ( json_decode( $a['body'], true )['return_path'] ?? '' ) ),'csp'=>"default-src 'self'",'status'=>200 );
	elseif ( strpos( $url, 'status' ) ) $b = array( 'ok'=>true,'product'=>'prism-research-access','protocol'=>'pra-v1','site_id'=>'00000000-0000-0000-0000-000000000001','public_origin'=>home_url(),'browser_transport'=>'same-origin-v1','challenge_ready'=>true );
	return array( 'headers'=>array(),'body'=>json_encode($b),'response'=>array('code'=>200,'message'=>'OK'),'cookies'=>array(),'filename'=>null );
}, 10, 3 );
add_action( 'init', static function () {
	if ( isset( $_GET['t_grant'] ) ) { PRA_Session::issue_grant( str_repeat( 'b', 64 ), 86400 ); header( 'X-Grant: ' . $_COOKIE['wordpress_pra_session'] ); echo 'ok'; exit; }
	if ( isset( $_GET['t_reg'] ) ) { $e = apply_filters( 'woocommerce_registration_errors', new WP_Error(), 'a', 'a@b.co' ); echo 'reg:' . implode( ',', $e->get_error_codes() ); exit; }
	if ( isset( $_GET['t_buy'] ) ) { $e = new WP_Error(); do_action( 'woocommerce_after_checkout_validation', array( 'billing_country' => 'US' ), $e ); echo 'buy:' . implode( ',', $e->get_error_codes() ) . ' hooks:' . (int) has_action( 'woocommerce_before_pay_action', array( 'PRA_Purchase', 'pay_order' ) ) . '/' . (int) has_action( 'woocommerce_checkout_validate_order_before_payment', array( 'PRA_Purchase', 'store_api' ) ); exit; }
	if ( isset( $_GET['t_hooks'] ) ) { echo 'seal:' . var_export( has_action( 'add_attachment', array( 'PRA_Files', 'mark_new_attachment' ) ), true ) . var_export( has_filter( 'wp_generate_attachment_metadata', array( 'PRA_Files', 'seal_generated_attachment' ) ), true ); exit; }
}, 200 );
add_action( 'wp_ajax_nopriv_fluentform_submit', static function () { wp_send_json_success( 'ff' ); } );
add_action( 'wp_ajax_nopriv_other', static function () { wp_send_json_success( 'other' ); } );
add_action( 'woocommerce_api_wc_shipstation', static function () { echo 'SHIPSTATION'; exit; } );
add_action( 'woocommerce_api_other', static function () { echo 'OTHERAPI'; exit; } );
add_action( 'rest_api_init', static function () { foreach ( array( array( 'nvm/v1','/status' ), array( 'vs-crm/v1','/api' ) ) as $x ) register_rest_route( $x[0], $x[1], array( 'methods'=>'GET,POST','callback'=>static fn() => 'ok','permission_callback'=>'__return_true' ) ); } );

add_filter( 'pra_allow_cache_seconds', static fn( $x ) => isset( $_SERVER['HTTP_X_T_NOCACHE'] ) ? 0 : $x );
add_action( 'init', static function () {
	if ( isset( $_GET['t_reset'] ) ) { delete_transient( 'voltera_prism_down' ); echo 'reset'; exit; }
	if ( isset( $_GET['t_age'] ) ) { $x = get_transient( 'voltera_prism_down' ); $x['until'] = time() - 1; set_transient( 'voltera_prism_down', $x, 120 ); echo 'aged'; exit; }
	if ( isset( $_GET['t_bad'] ) ) { set_transient( 'voltera_prism_down', array( 'until' => 5 ), 120 ); echo 'bad'; exit; }
	if ( isset( $_GET['t_state'] ) ) { echo 'state:' . wp_json_encode( get_transient( 'voltera_prism_down' ) ); exit; }
	if ( isset( $_GET['t_msg'] ) ) { $e = new WP_Error(); do_action( 'woocommerce_after_checkout_validation', array( 'billing_country' => 'US' ), $e ); echo 'msg:' . implode( '|', $e->get_error_messages() ); exit; }
	if ( isset( $_GET['t_paymsg'] ) ) { wc_load_cart(); wc_add_notice( 'KEEP', 'error' ); do_action( 'woocommerce_before_pay_action', wc_get_order( (int) $_GET['t_paymsg'] ) ); echo 'pay:' . implode( '|', wp_list_pluck( wc_get_notices( 'error' ), 'notice' ) ); exit; }
}, 200 );
