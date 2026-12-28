<?php
/**
 * Coupons > Promo & Owed Credit: each customer's store credit as two separate
 * fields. Promo credit has a $100 minimum order and an end date; owed credit
 * has neither. Staff can add or remove either kind here. The rules themselves
 * are in storefront-fixes.php; this file is only the screen.
 */

defined( 'ABSPATH' ) || exit;

final class Voltera_Credit_Admin {

	private const PAGE     = 'voltera-credit';
	private const ACTION   = 'voltera_credit_change';
	private const CAP      = 'manage_woocommerce';
	private const PER_PAGE = 25;
	/** Stops a typing slip such as 2500 for 25.00. */
	private const MAX = 5000;

	public static function boot(): void {
		add_action( 'acfw_register_admin_submenus', array( self::class, 'menu' ), 20 );
		add_action( 'admin_post_' . self::ACTION, array( self::class, 'change' ) );
	}

	public static function menu( $parent ): void {
		add_submenu_page( (string) $parent, 'Promo & Owed Credit', 'Promo & Owed Credit', self::CAP, self::PAGE, array( self::class, 'page' ) );
	}

	private static function url( array $args = array() ): string {
		return add_query_arg( array( 'page' => self::PAGE ) + $args, admin_url( 'admin.php' ) );
	}

	private static function money( float $amount ): string {
		return '$' . number_format( $amount, 2 );
	}

	/** Saves one form, then sends staff back to the customer, so a page refresh never repeats it. */
	public static function change(): void {
		if ( ! current_user_can( self::CAP ) ) wp_die( 'You are not allowed to change store credit.', 403 );
		$user_id = absint( $_POST['customer'] ?? 0 );
		check_admin_referer( self::ACTION . $user_id );
		$result = self::apply( $user_id, wp_unslash( $_POST ) );
		set_transient( 'voltera_credit_msg_' . get_current_user_id(), is_wp_error( $result ) ? array( 'error', $result->get_error_message() ) : array( 'success', $result ), 60 );
		wp_safe_redirect( self::url( array( 'customer' => $user_id ) ) );
		exit;
	}

	/** @return string|WP_Error What was done, for the notice. */
	public static function apply( int $user_id, array $form ) {
		$kind   = 'promo' === ( $form['kind'] ?? '' ) ? 'promo' : ( 'owed' === ( $form['kind'] ?? '' ) ? 'owed' : '' );
		$amount = (string) ( $form['amount'] ?? '' );
		$note   = sanitize_text_field( (string) ( $form['note'] ?? '' ) );
		$user   = get_userdata( $user_id );
		if ( ! $user || '' === $kind ) return new WP_Error( 'voltera_credit', 'Customer not found.' );
		if ( ! is_numeric( $amount ) || (float) $amount <= 0 ) return new WP_Error( 'voltera_credit', 'Enter an amount above $0.' );
		if ( (float) $amount > self::MAX ) return new WP_Error( 'voltera_credit', sprintf( 'The most you can change at once is %s.', self::money( self::MAX ) ) );
		$amount = round( (float) $amount, 2 );

		if ( 'remove' === ( $form['do'] ?? '' ) ) {
			$done = Voltera_Storefront_Fixes::remove_credit( $user_id, $kind, $amount, $note );
			return is_wp_error( $done ) ? $done : sprintf( 'Removed %1$s in %2$s credit.', self::money( $amount ), $kind );
		}
		if ( 'add' !== ( $form['do'] ?? '' ) ) return new WP_Error( 'voltera_credit', 'Choose Add or Remove.' );

		$expires = 0;
		if ( 'promo' === $kind ) {
			$date = DateTimeImmutable::createFromFormat( 'Y-m-d H:i:s', ( $form['ends'] ?? '' ) . ' 23:59:00', wp_timezone() );
			if ( ! $date || $date->format( 'Y-m-d' ) !== ( $form['ends'] ?? '' ) ) return new WP_Error( 'voltera_credit', 'Choose an end date for promo credit.' );
			$expires = $date->getTimestamp();
		}
		$entry = Voltera_Storefront_Fixes::add_credit( $user_id, $kind, $amount, $expires, $note );
		if ( is_wp_error( $entry ) ) return $entry;
		$text = sprintf( 'Added %1$s in %2$s credit.', self::money( $amount ), $kind );
		if ( ! empty( $form['email'] ) ) {
			try {
				WC()->mailer();
				do_action( 'acfwf_send_store_credit_adjustment_email', $entry, $entry->get_customer() );
				$text .= ' The customer was emailed.';
			} catch ( \Throwable $error ) {
				$text .= ' The email could not be sent.';
			}
		}
		return $text;
	}

	public static function page(): void {
		if ( ! current_user_can( self::CAP ) ) return;
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- shows data only
		$customer = get_userdata( absint( $_GET['customer'] ?? 0 ) );
		$search   = sanitize_text_field( wp_unslash( $_GET['s'] ?? '' ) );
		$paged    = max( 1, absint( $_GET['paged'] ?? 1 ) );
		// phpcs:enable
		echo '<div class="wrap"><h1>Promo &amp; Owed Credit</h1>';
		$key     = 'voltera_credit_msg_' . get_current_user_id();
		$message = get_transient( $key );
		if ( is_array( $message ) ) {
			delete_transient( $key );
			printf( '<div class="notice notice-%s"><p>%s</p></div>', esc_attr( $message[0] ), esc_html( $message[1] ) );
		}
		if ( ! function_exists( 'ACFWF' ) ) {
			echo '<p>Advanced Coupons is not active.</p>';
		} elseif ( $customer ) {
			self::customer( $customer );
		} else {
			self::customers( $search, $paged );
		}
		echo '</div>';
	}

	private static function customers( string $search, int $paged ): void {
		list( $ids, $total ) = self::find( $search, $paged );
		echo '<p>Promo credit needs $100 or more in products and has an end date. Owed credit has no minimum and never expires.</p>';
		printf(
			'<form method="get" style="margin:12px 0"><input type="hidden" name="page" value="%1$s"><label class="screen-reader-text" for="vc-s">Search customers</label><input type="search" id="vc-s" name="s" value="%2$s" placeholder="Name or email" class="regular-text"> <button class="button">Search customers</button>%3$s</form>',
			esc_attr( self::PAGE ),
			esc_attr( $search ),
			'' === $search ? '' : ' <a href="' . esc_url( self::url() ) . '">Clear</a>'
		);
		echo '<table class="wp-list-table widefat striped"><thead><tr><th scope="col">Customer</th><th scope="col">Promo credit</th><th scope="col">Promo ends</th><th scope="col">Owed credit</th><th scope="col">Total</th><th scope="col"><span class="screen-reader-text">Actions</span></th></tr></thead><tbody>';
		foreach ( $ids as $id ) {
			$user = get_userdata( $id );
			if ( ! $user ) continue;
			$credit = Voltera_Storefront_Fixes::credit_fields( $id );
			printf(
				'<tr><td><strong>%1$s</strong><br>%2$s</td><td>%3$s</td><td>%4$s</td><td>%5$s</td><td>%6$s</td><td><a class="button" href="%7$s">Manage</a></td></tr>',
				esc_html( $user->display_name ),
				esc_html( $user->user_email ),
				esc_html( self::money( $credit['promo'] ) ),
				$credit['promo'] > 0 && $credit['expires'] ? esc_html( wp_date( 'M j, Y', $credit['expires'] ) ) : '&mdash;',
				esc_html( self::money( $credit['owed'] ) ),
				esc_html( self::money( $credit['promo'] + $credit['owed'] ) ),
				esc_url( self::url( array( 'customer' => $id ) ) )
			);
		}
		if ( ! $ids ) echo '<tr><td colspan="6">No customers found.</td></tr>';
		echo '</tbody></table>';
		$links = paginate_links( array(
			'base'    => add_query_arg( 'paged', '%#%', self::url( '' === $search ? array() : array( 's' => rawurlencode( $search ) ) ) ),
			'format'  => '',
			'current' => $paged,
			'total'   => max( 1, (int) ceil( $total / self::PER_PAGE ) ),
		) );
		printf( '<div class="tablenav"><div class="tablenav-pages"><span class="displaying-num">%s</span> %s</div></div>', esc_html( number_format( $total ) . ( 1 === $total ? ' customer' : ' customers' ) ), wp_kses_post( (string) $links ) );
	}

	/**
	 * Everyone with credit, latest change first; a search also finds customers without any.
	 *
	 * @return array{0: int[], 1: int}
	 */
	public static function find( string $search, int $paged ): array {
		if ( '' !== $search ) {
			$query = new WP_User_Query( array(
				'search'         => '*' . $search . '*',
				'search_columns' => array( 'user_email', 'user_login', 'display_name' ),
				'number'         => self::PER_PAGE,
				'paged'          => $paged,
				'fields'         => 'ID',
			) );
			return array( array_map( 'intval', $query->get_results() ), (int) $query->get_total() );
		}
		global $wpdb;
		$from = "FROM {$wpdb->prefix}acfw_store_credits c JOIN {$wpdb->users} u ON u.ID = c.user_id GROUP BY c.user_id HAVING SUM(CASE WHEN c.entry_type = 'increase' THEN c.entry_amount ELSE -c.entry_amount END) > 0";
		// phpcs:disable WordPress.DB.PreparedSQL -- table names only
		$total = (int) $wpdb->get_var( "SELECT COUNT(*) FROM (SELECT c.user_id $from) t" );
		$ids   = $wpdb->get_col( $wpdb->prepare( "SELECT c.user_id $from ORDER BY MAX(c.entry_id) DESC LIMIT %d OFFSET %d", self::PER_PAGE, ( $paged - 1 ) * self::PER_PAGE ) );
		// phpcs:enable
		return array( array_map( 'intval', $ids ), $total );
	}

	private static function customer( WP_User $user ): void {
		ACFWF()->Store_Credits_Calculate->get_customer_balance( $user->ID, true );
		$credit = Voltera_Storefront_Fixes::credit_fields( $user->ID );
		printf( '<p><a href="%s">&larr; All customers</a></p><h2>%s <span style="font-weight:400">%s</span></h2>', esc_url( self::url() ), esc_html( $user->display_name ), esc_html( $user->user_email ) );
		echo '<div style="display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start">';
		self::field( $user->ID, 'promo', 'Promo credit', $credit['promo'], $credit['promo'] > 0 && $credit['expires'] ? 'Ends ' . wp_date( 'M j, Y', $credit['expires'] ) . '. Needs $100 or more in products.' : 'Needs $100 or more in products.', $credit['expires'] );
		self::field( $user->ID, 'owed', 'Owed credit', $credit['owed'], 'No minimum order. Never expires.', null );
		echo '</div>';
	}

	private static function field( int $user_id, string $kind, string $title, float $amount, string $rule, ?int $expires ): void {
		printf(
			'<div class="card" style="flex:1 1 320px;margin-top:0"><h2 style="margin-bottom:4px">%s</h2><p style="font-size:28px;line-height:1.2;margin:0">%s</p><p class="description">%s</p><form method="post" action="%s"><input type="hidden" name="action" value="%s"><input type="hidden" name="customer" value="%d"><input type="hidden" name="kind" value="%s">',
			esc_html( $title ),
			esc_html( self::money( $amount ) ),
			esc_html( $rule ),
			esc_url( admin_url( 'admin-post.php' ) ),
			esc_attr( self::ACTION ),
			(int) $user_id,
			esc_attr( $kind )
		);
		wp_nonce_field( self::ACTION . $user_id, '_wpnonce', true );
		printf( '<p><label for="vc-%1$s-amount">Amount ($)</label><br><input type="number" id="vc-%1$s-amount" name="amount" min="0.01" max="%2$d" step="0.01" required></p>', esc_attr( $kind ), (int) self::MAX );
		if ( 'promo' === $kind ) {
			$default = $expires && $expires > time() ? $expires : time() + 31 * DAY_IN_SECONDS;
			printf(
				'<p><label for="vc-ends">End date</label><br><input type="date" id="vc-ends" name="ends" min="%s" value="%s"><br><span class="description">11:59 PM %s. Applies to all of this customer\'s promo credit when you add more.</span></p>',
				esc_attr( wp_date( 'Y-m-d' ) ),
				esc_attr( wp_date( 'Y-m-d', $default ) ),
				esc_html( wp_date( 'T', $default ) )
			);
		}
		printf(
			'<p><label for="vc-%1$s-note">Note for staff (optional)</label><br><input type="text" id="vc-%1$s-note" name="note" maxlength="150" class="regular-text" style="max-width:100%%"></p><p><label><input type="checkbox" name="email" value="1"> Email the customer when adding</label></p><p><button class="button button-primary" name="do" value="add">Add %1$s credit</button> <button class="button" name="do" value="remove">Remove</button></p></form></div>',
			esc_attr( $kind )
		);
	}
}

Voltera_Credit_Admin::boot();
