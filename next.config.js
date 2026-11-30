/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation.
 * This is especially useful for Docker builds.
 */
import "./src/env.js";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import("next").NextConfig} */
const config = {
  async redirects() {
    return [
      // {
      //   source: "/partner-program",
      //   destination: "/",
      //   permanent: false,
      // },
    ];
  },
};

export default (phase) => ({
  ...config,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
});
