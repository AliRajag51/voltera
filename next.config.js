/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation.
 * This is especially useful for Docker builds.
 */
import "./src/env.js";
import { oldLinkRedirects } from "./src/old-links.js";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import("next").NextConfig} */
const config = {
  // Titles and descriptions come from WordPress; send them in <head> to every
  // visitor and crawler instead of streaming them in at the end of the page.
  htmlLimitedBots: /.*/,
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
      ...oldLinkRedirects(),
    ];
  },
};

export default (phase) => ({
  ...config,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
