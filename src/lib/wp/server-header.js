import "server-only";
import { createHmac } from "node:crypto";

/*
 * Tells WordPress a request comes from this server, so PRISM Gate does not
 * refuse it (integrations/wordpress/mu-plugins/voltera-prism-access.php).
 * Derived from the bridge key; the key itself is not sent. Server only.
 */
export function serverHeader() {
  const key = process.env.NVM_BRIDGE_KEY;
  if (!key) return {};
  return { "X-Voltera-Gate": createHmac("sha256", key).update("voltera-prism|server|v1").digest("hex") };
}
