import "server-only";
import { serverHeader } from "./server-header";

/*
 * Server-side transport to the WooCommerce backend (volterasciences.com).
 * Ported from the Nextgen storefront's store-api.js: same endpoints, same
 * rules, without that project's tracing layer.
 *
 *  - storeApi   WooCommerce Store API. A Cart-Token identifies the cart, which
 *               is what lets a headless client write without a nonce.
 *  - bridgeApi  NVM Headless Core (/wp-json/nvm/v1). Server to server only,
 *               authenticated with NVM_BRIDGE_KEY.
 *  - wcRest     WooCommerce REST v3 with the read-only key, for catalogue and
 *               COA data the Store API does not expose.
 *
 * Nothing here ever reaches the browser: the shop URL, the keys and the cart
 * token stay on the server.
 */

export const WP_URL = (process.env.WOOCOMMERCE_URL || "").replace(/\/$/, "");

// volterasciences.com answers a cart read in ~3s but spikes past 10s, so
// reads get 15s by default. Override with WOOCOMMERCE_REQUEST_TIMEOUT_MS.
const configuredTimeout = Number(process.env.WOOCOMMERCE_REQUEST_TIMEOUT_MS);
const READ_TIMEOUT_MS = Number.isFinite(configuredTimeout)
  ? Math.min(60_000, Math.max(5_000, configuredTimeout))
  : 15_000;
const WRITE_TIMEOUT_MS = Math.max(20_000, READ_TIMEOUT_MS);
const READ_RETRY_DELAY_MS = 350;
const USER_AGENT = "VolteraStorefront/1.0 (+https://volterasciences.com)";

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function requireUrl() {
  if (!WP_URL) {
    const error = new Error("WOOCOMMERCE_URL is not set.");
    error.status = 503;
    error.code = "not_configured";
    throw error;
  }
  return WP_URL;
}

async function send(url, options, timeoutMs) {
  try {
    return await fetch(url, {
      ...options,
      headers: { "User-Agent": USER_AGENT, ...serverHeader(), ...(options.headers || {}) },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error?.name !== "TimeoutError") throw error;
    const timeout = new Error(
      `WooCommerce did not respond within ${Math.round(timeoutMs / 1000)} seconds.`,
    );
    timeout.status = 503;
    timeout.code = "woocommerce_timeout";
    throw timeout;
  }
}

async function readErrorDetail(res) {
  try {
    const data = await res.json();
    return {
      code: typeof data?.code === "string" ? data.code : undefined,
      message: typeof data?.message === "string" ? data.message : undefined,
    };
  } catch {
    return {};
  }
}

/**
 * Call the Store API.
 *
 * Reads are retried once on a network failure or 5xx. Writes are never
 * replayed: a lost response does not prove WooCommerce refused the change, and
 * retrying could add an item twice. A cart GET without a token mints a
 * session, so callers pass `retry: false` for it.
 */
export async function storeApi(
  path,
  { method = "GET", body, token, revalidate, tags, retry = true } = {},
) {
  const base = requireUrl();
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Cart-Token"] = token;

  // Only public catalogue reads may be cached; anything per-visitor never is.
  const cacheable =
    /^\/products(?:[/?]|$)/.test(path) &&
    method === "GET" &&
    !token &&
    revalidate !== undefined;
  const cachePolicy = cacheable
    ? { next: { revalidate, ...(tags?.length ? { tags } : {}) } }
    : { cache: "no-store" };

  const attempts = method === "GET" && retry ? 2 : 1;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let res;
    try {
      res = await send(
        `${base}/wp-json/wc/store/v1${path}`,
        {
          method,
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          ...cachePolicy,
        },
        method === "GET" ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS,
      );
    } catch (error) {
      if (attempt + 1 < attempts) {
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      throw error;
    }

    // WooCommerce returns a fresh Cart-Token on every cart response.
    const nextToken = res.headers.get("cart-token") || token || null;

    if (!res.ok) {
      const canRetry = attempt + 1 < attempts && res.status >= 500;
      if (canRetry) {
        await res.body?.cancel().catch(() => {});
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      const detail =
        !cacheable && res.status >= 400 && res.status < 500
          ? await readErrorDetail(res)
          : (await res.body?.cancel().catch(() => {}), {});
      const error = new Error(`Store API error ${res.status}`);
      error.status = res.status;
      if (detail.code) error.code = detail.code;
      if (detail.message) error.upstreamMessage = detail.message;
      error.token = nextToken;
      throw error;
    }

    const data = await res.json().catch(() => null);
    if (data === null) {
      // An HTML error page served with 200 is never an empty cart.
      if (attempt + 1 < attempts) {
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      const error = new Error("Store API returned an invalid response.");
      error.status = 502;
      throw error;
    }

    return { data, token: nextToken };
  }

  throw new Error("Store API request did not complete.");
}

/**
 * Call the NVM Headless Core plugin. Every route is POST so credentials and
 * tokens stay out of URLs. Mutations are sent exactly once.
 *
 * `form: true` posts the body as an ordinary form, for the one route
 * (/register) whose WordPress hooks read $_POST.
 */
export async function bridgeApi(
  path,
  body = {},
  timeoutMs = READ_TIMEOUT_MS,
  { form = false } = {},
) {
  const base = requireUrl();
  const key = process.env.NVM_BRIDGE_KEY;
  if (!key) {
    const error = new Error("NVM_BRIDGE_KEY is not set.");
    error.status = 503;
    error.code = "not_configured";
    throw error;
  }

  const res = await send(
    `${base}/wp-json/nvm/v1${path}`,
    {
      method: "POST",
      headers: {
        "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json",
        "X-NVM-Bridge-Key": key,
      },
      body: form ? new URLSearchParams(body).toString() : JSON.stringify(body),
      cache: "no-store",
    },
    timeoutMs,
  );

  const data = await res.json().catch(() => null);
  if (data === null) {
    const error = new Error("Bridge returned an invalid response.");
    error.status = 502;
    throw error;
  }

  if (!res.ok) {
    const error = new Error(data?.message || `Bridge error ${res.status}`);
    error.status = res.status;
    if (typeof data?.code === "string") error.code = data.code;
    throw error;
  }

  return data;
}

/** Bridge calls that only read (me, orders, addresses) may retry once. */
export async function bridgeReadApi(path, body = {}) {
  try {
    return await bridgeApi(path, body);
  } catch (error) {
    const transient = !error.status || error.status >= 500;
    if (!transient) throw error;
    await wait(READ_RETRY_DELAY_MS);
    return bridgeApi(path, body);
  }
}

/**
 * WooCommerce REST v3 with the read-only key. GET only — the key cannot write,
 * and this helper refuses to try. Cached for `revalidate` seconds.
 */
export async function wcRest(path, { revalidate = 300, tags } = {}) {
  const base = requireUrl();
  const key = process.env.WC_CONSUMER_KEY;
  const secret = process.env.WC_CONSUMER_SECRET;
  if (!key || !secret) {
    const error = new Error("WC_CONSUMER_KEY / WC_CONSUMER_SECRET are not set.");
    error.status = 503;
    error.code = "not_configured";
    throw error;
  }

  const auth = Buffer.from(`${key}:${secret}`).toString("base64");

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let res;
    try {
      res = await send(
        `${base}/wp-json/wc/v3${path}`,
        {
          method: "GET",
          headers: { Accept: "application/json", Authorization: `Basic ${auth}` },
          next: { revalidate, ...(tags?.length ? { tags } : {}) },
        },
        READ_TIMEOUT_MS * 2,
      );
    } catch (error) {
      if (attempt === 0) {
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      throw error;
    }

    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      if (attempt === 0 && res.status >= 500) {
        await wait(READ_RETRY_DELAY_MS);
        continue;
      }
      const error = new Error(`WooCommerce REST error ${res.status}`);
      error.status = res.status;
      throw error;
    }

    const data = await res.json().catch(() => null);
    if (data === null) {
      const error = new Error("WooCommerce REST returned an invalid response.");
      error.status = 502;
      throw error;
    }
    return {
      data,
      totalPages: Number(res.headers.get("x-wp-totalpages")) || 1,
    };
  }

  throw new Error("WooCommerce REST request did not complete.");
}
