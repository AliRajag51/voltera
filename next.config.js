/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation.
 * This is especially useful for Docker builds.
 */
import "./src/env.js";
import { oldLinkRedirects } from "./src/old-links.js";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import("next").NextConfig} */
const config = {
  // Pages are built from WooCommerce, which can be slow. Fewer pages in
  // parallel lets them share the cached catalogue instead of all asking
  // WordPress at once, and each page gets up to three minutes.
  staticPageGenerationTimeout: 180,
  experimental: {
    cpus: 2,
    staticGenerationMaxConcurrency: 2,
  },
  images: {
    // Product photography is served by WooCommerce.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "volterasciences.com",
        pathname: "/wp-content/uploads/**",
      },
    ],
  },
  async redirects() {
    return [
      // The Vercel address sends visitors to the real domain. Only that exact
      // host is matched: volterasciences.com (WordPress) is never redirected.
      {
        source: "/:path*",
        has: [{ type: "host", value: "voltera-roan.vercel.app" }],
        destination: "https://www.volterasciences.com/:path*",
        permanent: false,
      },
      ...oldLinkRedirects(),
    ];
  },
};

export default (phase) => ({
  ...config,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
