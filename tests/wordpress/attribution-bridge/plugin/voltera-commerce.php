<?php
/**
 * Plugin Name: Voltera Commerce (test loader)
 * Description: Test stand-in for the live loader: loads only the attribution bridge, the way the live loader should (one require_once).
 */
defined( 'ABSPATH' ) || exit;
require_once __DIR__ . '/modules/attribution-bridge.php';
