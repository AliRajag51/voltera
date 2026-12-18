#!/usr/bin/env bash
# Tests voltera-commerce/modules/attribution-bridge.php on a disposable local
# WooCommerce (docker-compose.yml). Places real classic-checkout orders with
# Cash on delivery over HTTP, the way a shopper's browser does.
# Usage: ./run.sh   (needs Docker and Node; uses port 8089)
set -euo pipefail
cd "$(dirname "$0")"
export MSYS_NO_PATHCONV=1
SITE=http://localhost:8089
wp() { docker compose run --rm -T cli "$@" 2>/dev/null; }
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "  ok   $1"; pass=$((pass+1)); else echo "  FAIL $1: expected [$3] got [$2]"; fail=$((fail+1)); fi; }

echo "== Starting WordPress"
docker compose up -d --wait db wp >/dev/null
for i in $(seq 1 60); do curl -s -o /dev/null "$SITE/wp-login.php" && break; sleep 2; done

if ! wp core is-installed; then
  echo "== Installing WordPress, WooCommerce and Metorik Helper"
  wp core install --url="$SITE" --title="VAB test" --admin_user=admin --admin_password=admin --admin_email=admin@example.invalid --skip-email >/dev/null
  wp plugin install woocommerce metorik-helper --activate >/dev/null
  wp plugin activate voltera-commerce >/dev/null
  wp option update woocommerce_coming_soon no >/dev/null
  wp option update woocommerce_store_address "1 Test St" >/dev/null
  wp option update woocommerce_default_country "US:TX" >/dev/null
  wp option update woocommerce_currency USD >/dev/null
  wp option update woocommerce_cod_settings '{"enabled":"yes","title":"Cash on delivery","enable_for_methods":[],"enable_for_virtual":"yes"}' --format=json >/dev/null
  page=$(wp post create --post_type=page --post_status=publish --post_title="Classic checkout" --post_content='[woocommerce_checkout]' --porcelain)
  wp option update woocommerce_checkout_page_id "$page" >/dev/null
  wp wc product create --name="Test vial" --type=simple --regular_price=10 --virtual=true --user=admin >/dev/null
  wp rewrite structure '/%postname%/' >/dev/null
fi
PRODUCT=$(wp wc product list --user=admin --field=id | head -1)
CHECKOUT=$(wp eval 'echo get_permalink( wc_get_page_id( "checkout" ) );')
echo "   WooCommerce $(wp plugin get woocommerce --field=version), Metorik Helper $(wp plugin get metorik-helper --field=version), product $PRODUCT"

# A storefront cookie, made by the storefront's own code.
VALID=$(cd ../../.. && node -e '
import("./src/lib/attribution.js").then(m => {
  const u = new URL("https://www.volterasciences.com/shop?utm_source=retainful&utm_medium=email&utm_campaign=dec17_drop");
  const h = new Headers({ "sec-fetch-dest": "document", "sec-fetch-mode": "navigate" });
  process.stdout.write(m.attributionUpdate({ url: u, headers: h, cookieValue: "", consentValue: "" }).set);
});')
# What Metorik's script leaves after a tagless first visit to the checkout (production today).
MTK=$(node -e 'process.stdout.write(encodeURIComponent(JSON.stringify({type:"typein",utm_source:"(direct)",session_entry:"https://volterasciences.com/checkout/"})))')

# Places one order. $1 = vs_attr cookie value ("" for none). Prints the order ID.
place_order() {
  local jar; jar=$(mktemp -p . .jar.XXXXXX)  # relative: Windows curl cannot use /tmp
  # The shopper's cookies, as the storefront and Metorik's script would leave them.
  printf 'localhost\tFALSE\t/\tFALSE\t0\tmtk_src_trk\t%s\n' "$MTK" > "$jar"
  [ -n "$1" ] && printf 'localhost\tFALSE\t/\tFALSE\t0\tvs_attr\t%s\n' "$1" >> "$jar"
  curl -s -c "$jar" -b "$jar" -o /dev/null "$SITE/?add-to-cart=$PRODUCT"
  local nonce
  nonce=$(curl -s -c "$jar" -b "$jar" "$CHECKOUT" | grep -o 'name="woocommerce-process-checkout-nonce" value="[^"]*"' | sed 's/.*value="//;s/"//')
  curl -s -c "$jar" -b "$jar" "$SITE/?wc-ajax=checkout" \
    --data-urlencode "woocommerce-process-checkout-nonce=$nonce" \
    --data "billing_first_name=Test&billing_last_name=Buyer&billing_country=US&billing_address_1=1%20Main%20St&billing_city=Austin&billing_state=TX&billing_postcode=78701&billing_phone=5125550100&billing_email=buyer%40example.invalid&payment_method=cod&wc_order_attribution_source_type=typein&wc_order_attribution_utm_source=(direct)&wc_order_attribution_utm_medium=(none)" \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);const m=(j.redirect||"").match(/order-received\/(\d+)/);process.stdout.write(j.result==="success"&&m?m[1]:"FAILED:"+(j.messages||s).toString().replace(/<[^>]+>/g," ").trim().slice(0,200))}catch{process.stdout.write("FAILED:"+s.slice(0,200))}})'
  rm -f "$jar"
}
meta() { wp eval "echo (string) wc_get_order($1)->get_meta('$2');"; }
status() { wp eval "echo wc_get_order($1)->get_status();"; }
storefront() { meta "$1" _voltera_attribution | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);process.stdout.write([j.l.t,j.l.s,j.l.m,j.l.c].join("/"))}catch{process.stdout.write("none")}})'; }

reset() { wp option update voltera_attribution_bridge "$1" >/dev/null; wp option delete vab_test_throw vab_test_type_error >/dev/null || true; }

echo "== 1. Log mode, storefront cookie present"
reset log; id=$(place_order "$VALID")
check "order placed and paid (COD)" "$(status "$id")" "processing"
check "storefront source saved" "$(storefront "$id")" "utm/retainful/email/dec17_drop"
check "WooCommerce field untouched" "$(meta "$id" _wc_order_attribution_source_type)" "typein"
check "Metorik field untouched" "$(meta "$id" _metorik_source_type)" "typein"
check "comparison saved" "$(meta "$id" _voltera_attribution_compare | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);process.stdout.write(String(j.woocommerce_direct&&j.metorik_direct&&j.storefront.source==="retainful"))})')" "true"

echo "== 2. Log mode, no storefront cookie"
reset log; id=$(place_order "")
check "order placed" "$(status "$id")" "processing"
check "no source saved" "$(meta "$id" _voltera_attribution)" ""
check "comparison still saved" "$(meta "$id" _voltera_attribution_compare | grep -c '"storefront":null')" "1"

echo "== 3. Damaged and hostile cookies"
for bad in "garbage" "%%%%" "$(printf 'x%.0s' $(seq 1 3000))" "$(printf '{"v":1,"l":{"t":"utm","s":"<script>alert(1)</script>","ts":1797600000}}' | base64 -w0 | tr '+/' '-_' | tr -d '=')"; do
  id=$(place_order "$bad")
  check "order placed with cookie '${bad:0:16}…'" "$(status "$id")" "processing"
done
check "script tags stripped from the last one" "$(storefront "$id")" "utm/scriptalert(1)/script//"

echo "== 4. A failure inside the module"
reset log; wp option update vab_test_throw 1 >/dev/null; id=$(place_order "$VALID")
check "order placed and paid despite an exception" "$(status "$id")" "processing"
check "nothing saved" "$(meta "$id" _voltera_attribution_compare)" ""
check "failure logged" "$(wp eval 'foreach ( glob( WP_CONTENT_DIR . "/uploads/wc-logs/voltera-attribution-bridge-*.log" ) as $f ) echo substr_count( file_get_contents( $f ), "vab test fault" );' | tr -d '\n' | grep -c '[1-9]')" "1"
reset log; wp option update vab_test_type_error 1 >/dev/null; id=$(place_order "$VALID")
check "order placed when a filter returns the wrong type" "$(status "$id")" "processing"

echo "== 5. Switched off in the admin"
reset off; id=$(place_order "$VALID")
check "order placed" "$(status "$id")" "processing"
check "nothing saved" "$(meta "$id" _voltera_attribution_compare)" ""

echo "== 6. Emergency switch in wp-config.php"
reset log; wp config set VOLTERA_ATTRIBUTION_BRIDGE false --raw >/dev/null; id=$(place_order "$VALID")
check "order placed" "$(status "$id")" "processing"
check "nothing saved" "$(meta "$id" _voltera_attribution_compare)" ""
wp config delete VOLTERA_ATTRIBUTION_BRIDGE >/dev/null

echo "== 7. Admin page"
check "page renders for an administrator" "$(wp eval 'wp_set_current_user(1); ob_start(); Voltera_Attribution_Bridge::page(); echo substr_count( ob_get_clean(), "dec17_drop" ) > 0 ? "yes" : "no";')" "yes"

echo "== $pass passed, $fail failed"
[ "$fail" -eq 0 ]
