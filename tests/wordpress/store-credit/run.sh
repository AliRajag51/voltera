#!/usr/bin/env bash
# Tests the promo / owed store credit rules on a disposable local WooCommerce
# with the free Advanced Coupons plugin, at the live site's versions.
# Usage: ./run.sh   (needs Docker; the first run also installs the shop)
set -euo pipefail
cd "$(dirname "$0")"
docker compose up -d --wait db wp >/dev/null 2>&1
docker compose run --rm -T --entrypoint sh cli -ec '
  wp() { php -d memory_limit=512M /usr/local/bin/wp "$@"; }
  for i in $(seq 1 30); do [ -f wp-config.php ] && break; sleep 1; done
  if [ "$(wp option get vsc_ready 2>/dev/null || true)" != 1 ]; then
    wp core is-installed 2>/dev/null || wp core install --url=http://localhost --title="VSC test" --admin_user=admin --admin_password=admin --admin_email=admin@example.invalid --skip-email
    # The first activation can stop on a notice, and a download can fail: try each plugin up to three times.
    for p in woocommerce:11.3.1 advanced-coupons-for-woocommerce-free:4.7.7; do
      for try in 1 2 3; do
        wp plugin is-active "${p%%:*}" && break
        wp plugin install "${p%%:*}" --version="${p##*:}" --activate || true
      done
    done
    wp plugin activate voltera-commerce
    wp plugin is-active woocommerce
    wp plugin is-active advanced-coupons-for-woocommerce-free
    wp option update woocommerce_currency USD
    wp option update woocommerce_cod_settings "{\"enabled\":\"yes\",\"title\":\"Cash on delivery\",\"enable_for_methods\":[],\"enable_for_virtual\":\"yes\"}" --format=json
    wp option update vsc_ready 1
  fi
  wp eval-file /cases.php
' 2>/tmp/vsc-err.log || { tail -20 /tmp/vsc-err.log; exit 1; }
