<?php
/* Test-only switches, set with `wp option update`. Never installed on the live site. */
add_filter( 'voltera_attribution_bridge_record', static function ( $record ) {
	if ( get_option( 'vab_test_throw' ) ) throw new RuntimeException( 'vab test fault' );
	if ( get_option( 'vab_test_type_error' ) ) return 'not-an-array';
	return $record;
}, 10, 1 );
