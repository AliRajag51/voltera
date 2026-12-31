/*
 * PRISM Research Access on the storefront.
 *
 * PRISM Gate runs on WordPress (volterasciences.com) and remembers a visitor
 * in a cookie this site cannot read. So a visitor to a protected page goes:
 *
 *   /api/prism/start    sets a one-use state cookie, sends them to WordPress
 *   WordPress           PRISM's own entrance, or straight through if admitted
 *   /api/prism/return   checks WordPress's signed answer, sets a short pass
 *
 * If PRISM is switched off on WordPress first (the quick way back), WordPress
 * says so in its answer. The visitor gets a shorter pass and this site's own
 * 21+ pop-up, so there is never a moment without either.
 *
 * The WordPress half is integrations/wordpress/mu-plugins/voltera-prism-access.php.
 * Off unless PRISM_GATE is "on". WebCrypto only: middleware uses this file.
 */

export const PASS_COOKIE = "prism_pass";
export const STATE_COOKIE = "prism_state";
/** Not a pass: tells the page PRISM has already asked, so the 21+ pop-up need not. */
export const CONFIRMED_COOKIE = "prism_confirmed";
/** After this the visitor goes through WordPress again (unseen while PRISM still admits them). */
export const PASS_SECONDS = 30 * 60;
/** A pass given while PRISM was off on WordPress. */
export const OFF_PASS_SECONDS = 10 * 60;
export const STATE_SECONDS = 60 * 60;

const encoder = new TextEncoder();

/**
 * Developers only: `next dev` with PRISM_LOCAL_PREVIEW=on shows the storefront
 * without PRISM or the 21+ pop-up. Every built site has NODE_ENV "production"
 * (fixed at build time), so no deployment, preview included, can use it.
 */
export const localPreview = () =>
  process.env.NODE_ENV === "development" && !process.env.VERCEL && process.env.PRISM_LOCAL_PREVIEW === "on";

export const prismGateOn = () => process.env.PRISM_GATE === "on" && !localPreview();

export async function sign(secret, message) {
  if (!secret) throw new Error("PRISM signing key is unavailable.");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(mac), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const now = () => Math.floor(Date.now() / 1000);

/** The header that tells WordPress a request comes from this server. */
export const serverHeaderValue = (secret) => sign(secret, "voltera-prism|server|v1");

/* "prism": PRISM admitted the visitor. "off": PRISM was off on WordPress. */
const KINDS = {
  prism: { pass: "pass", answer: "answer", seconds: PASS_SECONDS },
  off: { pass: "pass-off", answer: "answer-off", seconds: OFF_PASS_SECONDS },
};

export async function newPass(secret, kind = "prism", at = now()) {
  const expires = at + KINDS[kind].seconds;
  return `${expires}.${await sign(secret, `voltera-prism|${KINDS[kind].pass}|v1|${expires}`)}`;
}

/** "prism", "off", or null for no valid pass. */
export async function passKind(secret, value, at = now()) {
  const match = /^(\d{10})\.([0-9a-f]{64})$/.exec(value || "");
  if (!match || Number(match[1]) <= at) return null;
  for (const [kind, { pass, seconds }] of Object.entries(KINDS)) {
    if (Number(match[1]) <= at + seconds && same(match[2], await sign(secret, `voltera-prism|${pass}|v1|${match[1]}`))) return kind;
  }
  return null;
}

/** May this visitor see products? Everyone may while PRISM is off here. */
export const passesPrism = async (value) => !prismGateOn() || (await passKind(process.env.NVM_BRIDGE_KEY, value)) !== null;

/** WordPress's answer: "<expires>.<signature>" over this browser's own state. Returns the kind, or null. */
export async function answerKind(secret, state, value, at = now()) {
  const match = /^(\d{10})\.([0-9a-f]{64})$/.exec(value || "");
  if (!match || !/^[0-9a-f]{64}$/.test(state || "") || Number(match[1]) <= at) return null;
  for (const [kind, { answer }] of Object.entries(KINDS)) {
    if (same(match[2], await sign(secret, `voltera-prism|${answer}|v1|${match[1]}|${state}`))) return kind;
  }
  return null;
}
