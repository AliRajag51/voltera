/*
 * Old WordPress addresses -> the matching page on this site, so bookmarks,
 * search results and partner links keep working. Query strings (?ref=, utm_*)
 * are carried over by Next. Order matters: the first match wins.
 */

/* Pages that moved for good. */
const MOVED = [
  // Products and categories. ":rest*" keeps partner links (/product/x/ref/7).
  ["/product/:slug/:rest*", "/products/:slug/:rest*"],
  ["/product-category/bac-water/:rest*", "/shop?category=supplies"],
  ["/product-category/:slug/:rest*", "/shop?category=:slug"],
  ["/product-tag/:rest*", "/shop"],
  ["/shop/page/:rest*", "/shop"],

  // Certificates
  ["/coa-library/:rest*", "/coa"],

  // Account
  ["/my-account/orders/:rest*", "/account/orders"],
  ["/my-account/view-order/:rest*", "/account/orders"],
  ["/my-account/downloads/:rest*", "/account/downloads"],
  ["/my-account/edit-address/:rest*", "/account/addresses"],
  ["/my-account/edit-account/:rest*", "/account/details"],
  ["/my-account/payment-methods/:rest*", "/account/payment-methods"],
  ["/my-account/lost-password/:rest*", "/account/lost-password"],
  ["/my-account/:rest*", "/account"],

  // Policies and other pages
  ["/terms-conditions", "/terms-and-conditions"],
  ["/refund-returns", "/refund-policy"],
  ["/shipping-policy-new", "/shipping-policy"],
  ["/thank-you", "/"],
  ["/hello-world", "/"],

  // Blog: WordPress kept posts at the root and had category archives.
  [
    "/buy-research-peptides-understanding-laboratory-procurement-requirements",
    "/blog/buy-research-peptides-understanding-laboratory-procurement-requirements",
  ],
  [
    "/research-peptides-usa-understanding-quality-and-industry-standards",
    "/blog/research-peptides-usa-understanding-quality-and-industry-standards",
  ],
  ["/category/:rest*", "/blog"],
];

/* Affiliate pages still live on WordPress. Only www sends visitors there, so
   this can never loop if another host ever serves this site. */
const WORDPRESS_ONLY = ["/affiliate-area", "/affiliate-login", "/affiliate-registration"];

export function oldLinkRedirects() {
  return [
    // Vercel's own address for this site: send visitors to the real one. API
    // calls are left alone so nothing in progress breaks.
    {
      // On Vercel the pattern below does not match the home page.
      source: "/",
      has: [{ type: "host", value: "voltera-roan.vercel.app" }],
      destination: "https://www.volterasciences.com/",
      permanent: false,
    },
    {
      source: "/:path((?!api/|_next/).*)",
      has: [{ type: "host", value: "voltera-roan.vercel.app" }],
      destination: "https://www.volterasciences.com/:path",
      permanent: false,
    },
    // The WordPress admin and its sign-in live on the main domain.
    ...["/wp-admin/:rest*", "/wp-login.php"].map((source) => ({
      source,
      destination: `https://volterasciences.com${source}`,
      permanent: false,
    })),
    // A password-reset link from a WooCommerce email.
    {
      source: "/my-account/lost-password",
      has: [{ type: "query", key: "key" }],
      destination: "/account/reset-password",
      permanent: true,
    },
    // WordPress's search: /?s=bpc&post_type=product
    {
      source: "/",
      has: [{ type: "query", key: "s", value: "(?<term>.+)" }],
      destination: "/shop?search=:term",
      permanent: true,
    },
    ...MOVED.map(([source, destination]) => ({ source, destination, permanent: true })),
    ...WORDPRESS_ONLY.map((path) => ({
      source: `${path}/:rest*`,
      has: [{ type: "host", value: "www.volterasciences.com" }],
      destination: `https://volterasciences.com${path}/:rest*`,
      permanent: false,
    })),
  ];
}
