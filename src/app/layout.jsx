import CartShell from "@/components/cart/CartShell";
import { CatalogProvider } from "@/context/CatalogContext";
import { cookies } from "next/headers";
import { isBogoKnownLive } from "@/lib/wp/bogo";
import { bogoEnded } from "@/lib/bogo-end";
import { getCampaign } from "@/lib/wp/daily-drops";
import { isGiftDay } from "@/lib/wp/gift-day";
import { getVisibleCatalog } from "@/lib/wp/catalog";
import { PASS_COOKIE, localPreview, passKind, prismGateOn } from "@/lib/prism-pass";
import MembersCatalogPopup from "@/components/MembersCatalogPopup";
import SiteScripts from "@/components/SiteScripts";
import { GTM_ID, STAPE_GTM_ID, STAPE_URL } from "@/lib/tracking";
import FloatingCart from "@/components/FloatingCart";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
// import NewsletterPopup from "@/components/NewsletterPopup";
import ResearcherGate from "@/components/ResearcherGate";
import WelcomePopup from "@/components/WelcomePopup";

import "@/styles/globals.css";

import localFont from "next/font/local";
const SITE_URL = "https://www.volterasciences.com";
const OG_IMAGE = `${SITE_URL}/brand/og-image-v3.png`;

export const metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "Voltera Sciences | Premium Research Peptides",
    template: "%s | Voltera Sciences",
  },

  description:
    "Discover premium research peptides at Voltera Sciences. Explore laboratory-tested research compounds with independent third-party testing, verified purity, and COA documentation.",

  applicationName: "Voltera Sciences",

  keywords: [
    "Voltera Sciences",
    "Research Peptides",
    "Premium Research Peptides",
    "Laboratory Research",
    "Research Compounds",
    "Third-Party Tested Peptides",
    "Certificate of Analysis",
    "COA Verified Peptides",
    "Scientific Research",
    "Laboratory Tested Peptides",
  ],

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    title: "Voltera Sciences | Premium Research Peptides",
    description:
      "Purity. Precision. Performance. Discover premium research compounds with independent third-party testing and verified COA documentation.",
    url: SITE_URL,
    siteName: "Voltera Sciences",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Voltera Sciences - Premium Research Peptides",
        type: "image/png",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Voltera Sciences | Premium Research Peptides",
    description:
      "Purity. Precision. Performance. Premium research compounds by Voltera Sciences.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Voltera Sciences - Premium Research Peptides",
      },
    ],
  },

  icons: {
    icon: "/favicon.ico",
  },
};
const headingFont = localFont({
  src: [
    { path: "./fonts/poppins-400.woff2", weight: "400" },
    { path: "./fonts/poppins-500.woff2", weight: "500" },
    { path: "./fonts/poppins-600.woff2", weight: "600" },
    { path: "./fonts/poppins-700.woff2", weight: "700" },
    { path: "./fonts/poppins-800.woff2", weight: "800" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const bodyFont = localFont({
  src: "./fonts/dm-sans.woff2",
  weight: "100 1000",
  variable: "--font-dm-sans",
  display: "swap",
});

export default async function RootLayout({ children }) {
  // WooCommerce is the catalogue. A failed read renders an empty shop rather
  // than taking every page down with it.
  // Every product is listed for everyone, as on WordPress. A signed-out visitor
  // is gated when opening a product page (middleware) or adding a members-only
  // product to the cart (CartContext).
  const jar = await cookies();
  const signedIn = Boolean(jar.get("wp_auth")?.value);
  // The policy and contact pages stay open with PRISM on, without the products.
  const gateOn = prismGateOn();
  const pass = gateOn ? await passKind(process.env.NVM_BRIDGE_KEY, jar.get(PASS_COOKIE)?.value) : null;
  const mayBrowse = !gateOn || pass !== null;
  const products = mayBrowse ? await getVisibleCatalog().catch(() => []) : [];
  const bogoLive = await isBogoKnownLive();
  // Only whether it is on and when prices change next; never what is in a box.
  const { on, now, changesAt } = await getCampaign([]);
  // The free gifts run past the Christmas campaign, until the BOGO ends.
  // Voltera Gift Rewards are ongoing, whatever the sitewide promotion (client, 2027-01-01).
  const giftDay = await isGiftDay();

  return (
    <html
      lang="en"
      translate="no"
      className={`${headingFont.variable} ${bodyFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Browser translation rewrites product names (MOTS-c became WORDS-c). */}
        <meta name="google" content="notranslate" />
        {/* Runs before first paint: a visitor who already passed the
            researcher gate never sees it flash. PRISM's entrance asks the same
            questions, so passing it counts, and analytics start the same way. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(/(?:^|; )prism_confirmed=1(?:;|$)/.test(document.cookie))localStorage.setItem('spectrum-researcher-verified-v1','accepted');if(localStorage.getItem('spectrum-researcher-verified-v1')==='accepted')document.documentElement.setAttribute('data-researcher','ok')}catch(e){}",
          }}
        />
      </head>
      <body style={localPreview() ? { overflow: "auto" } : undefined} className="font-sans antialiased">
        <noscript>
          <iframe
            title="Google Tag Manager"
            src={"https://www.googletagmanager.com/ns.html?id=" + GTM_ID}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
          <iframe
            title="Google Tag Manager (ads agency)"
            src={STAPE_URL + "/ns.html?id=" + STAPE_GTM_ID}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <SiteScripts />
        <CatalogProvider products={products} signedIn={signedIn} bogoLive={bogoLive} bogoEnded={bogoEnded()} campaign={{ on, now, changesAt, giftDay }}>
        <CartShell>
          {/* PRISM is the one gate when it is on; if it is off on WordPress, this asks. */}
          {(!gateOn || pass === "off") && !localPreview() && <ResearcherGate />}
          {!signedIn && <MembersCatalogPopup />}
          {signedIn && <WelcomePopup />}
          {/* <NewsletterPopup /> */}
          <FloatingCart />

          <Header />

          {children}

          <Footer />
        </CartShell>
        </CatalogProvider>
      </body>
    </html>
  );
}
