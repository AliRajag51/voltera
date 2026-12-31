import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    NODE_ENV: z.enum(["development", "test", "production"]),
    // WooCommerce backend. All server-only: never prefix with NEXT_PUBLIC_.
    WOOCOMMERCE_URL: z.string().url(),
    NVM_BRIDGE_KEY: z.string().min(32),
    WC_CONSUMER_KEY: z.string().startsWith("ck_"),
    WC_CONSUMER_SECRET: z.string().startsWith("cs_"),
    CATALOG_REVALIDATE: z.coerce.number().int().positive().optional(),
    // PRISM entrance before the shop, cart and checkout (src/lib/prism-pass.js). Off unless "on".
    PRISM_GATE: z.enum(["on", "off"]).optional(),
    // Local `next dev` only: no PRISM and no 21+ pop-up. Ignored by every built site.
    PRISM_LOCAL_PREVIEW: z.enum(["on", "off"]).optional(),
    // "Continue with Google". Off unless "on" and both credentials are set.
    GOOGLE_LOGIN_ENABLED: z.enum(["on", "off"]).optional(),
    GOOGLE_CLIENT_ID: z.string().endsWith(".apps.googleusercontent.com").optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // NEXT_PUBLIC_CLIENTVAR: z.string(),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    WOOCOMMERCE_URL: process.env.WOOCOMMERCE_URL,
    NVM_BRIDGE_KEY: process.env.NVM_BRIDGE_KEY,
    WC_CONSUMER_KEY: process.env.WC_CONSUMER_KEY,
    WC_CONSUMER_SECRET: process.env.WC_CONSUMER_SECRET,
    CATALOG_REVALIDATE: process.env.CATALOG_REVALIDATE,
    PRISM_GATE: process.env.PRISM_GATE,
    PRISM_LOCAL_PREVIEW: process.env.PRISM_LOCAL_PREVIEW,
    GOOGLE_LOGIN_ENABLED: process.env.GOOGLE_LOGIN_ENABLED,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    // NEXT_PUBLIC_CLIENTVAR: process.env.NEXT_PUBLIC_CLIENTVAR,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
