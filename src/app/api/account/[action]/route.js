import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { needsTwoFactorCode } from "@/lib/wp/two-factor";
import { bridgeApi, bridgeReadApi } from "@/lib/wp/store-api";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  tokenCookieOptions,
  cartOwnerMatches,
  clearCartCookies,
  clearSessionCookies,
  isSessionUser,
  rebindCartOwner,
  setSessionCookies,
} from "@/lib/wp/session";
import { sameOrigin, forbidden } from "@/lib/wp/same-origin";
import { rateLimit, clientKey, tooManyRequests } from "@/lib/wp/rate-limit";

/*
 * Customer accounts, backed by WordPress through the NVM Headless Core.
 *
 * WordPress performs every check (wp_authenticate, lockouts, reset keys); this
 * route only carries the answer back and holds the resulting session in an
 * httpOnly cookie. Credentials pass through in memory for one request and are
 * never logged or echoed.
 *
 *   GET  /api/account/me
 *   POST /api/account/{login|register|logout|forgot|reset|password|details|address-save}
 */

const noStore = { "Cache-Control": "private, no-store" };

const MESSAGES = {
  nvm_bad_credentials: "Those details did not match an account.",
  nvm_bad_request: "Please fill in every required field.",
  nvm_throttled: "Too many attempts. Wait a few minutes and try again.",
  nvm_email_taken: "An account already exists for that email. Try signing in instead.",
  nvm_bad_email: "That email address is not valid.",
  nvm_weak_password: "Use a password of at least 8 characters.",
  nvm_bad_reset_key: "That reset link has expired. Request a new one.",
  nvm_registration_closed: "Account registration is not open.",
  nvm_access_denied: "This account cannot sign in here.",
  nvm_unauthenticated: "Please sign in again.",
  nvm_invalid_address: "Please check the highlighted address fields.",
  nvm_bad_password: "That password is not correct.",
  nvm_update_failed: "That change could not be saved.",
};

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

function failure(error, fallback = "Something went wrong. Please try again.") {
  const code = typeof error?.code === "string" ? error.code : "";
  const status = error?.status >= 400 && error?.status < 500 ? error.status : 502;
  const known = MESSAGES[code];
  // A 4xx bridge message is WordPress's own customer-facing sentence.
  const message =
    known || (status < 500 && error?.message && error.message.length < 200 ? error.message : fallback);
  const body = { error: message, code: code || undefined };
  if (Array.isArray(error?.fields)) body.fields = error.fields;
  return json(body, status);
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

const text = (value, max = 200) => String(value ?? "").trim().slice(0, max);

/* ------------------------------------------------------------------- reads */

function mapOrder(order) {
  return {
    id: order.id,
    order_number: `#${order.number ?? order.id}`,
    date: order.date,
    status: order.status_label || order.status,
    status_slug: order.status,
    total: Number(order.total) || 0,
    currency: order.currency || "USD",
    item_count: order.item_count,
    // WooCommerce's own payment page for an unpaid order; null otherwise.
    pay_url: typeof order.pay_url === "string" && order.pay_url.startsWith("https://") ? order.pay_url : null,
    items: (order.items || []).map((item) => ({
      name: item.name,
      quantity: item.quantity,
    })),
  };
}

async function readMe() {
  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value;
  if (!auth) return json({ user: null, orders: [], addresses: null });

  let me;
  try {
    me = await bridgeReadApi("/me", { auth });
  } catch (error) {
    const rejected = error?.status === 401 || error?.status === 403;
    const res = json(
      { user: null, orders: [], addresses: null, ...(rejected ? {} : { unavailable: true }) },
      rejected ? 200 : 503,
    );
    if (rejected) clearSessionCookies(res, { clearCart: false });
    return res;
  }
  if (!isSessionUser(me?.user)) return json({ user: null, orders: [], addresses: null });

  const [orders, addresses] = await Promise.all([
    bridgeReadApi("/me/orders", { auth, limit: 20, page: 1 }).catch(() => null),
    bridgeReadApi("/me/addresses", { auth }).catch(() => null),
  ]);

  const billingPhone = addresses?.billing?.phone || "";
  return json({
    user: { ...me.user, phone: billingPhone },
    orders: Array.isArray(orders?.orders) ? orders.orders.map(mapOrder) : [],
    orders_total: orders?.total ?? 0,
    addresses: addresses
      ? {
          billing: addresses.billing,
          shipping: addresses.shipping,
          countries: addresses.countries,
          billing_states: addresses.billing_states,
          shipping_states: addresses.shipping_states,
        }
      : null,
  });
}

export async function GET(request, { params }) {
  const { action } = await params;
  if (action !== "me") return json({ error: "Not found." }, 404);
  return readMe();
}

/* ------------------------------------------------------------------ writes */

async function signInOrRegister(request, mode, body) {
  const jar = await cookies();
  const previousAuth = jar.get(AUTH_COOKIE)?.value || null;
  const heldCart = cartOwnerMatches(jar, previousAuth)
    ? jar.get(TOKEN_COOKIE)?.value || null
    : null;

  const payload = {
    email: text(body.email, 254),
    password: String(body.password ?? ""),
  };
  if (!payload.email || !payload.password) {
    return json({ error: MESSAGES.nvm_bad_request }, 400);
  }
  // Two-factor accounts (WordPress admins): Wordfence accepts the code directly
  // after the password, and does all the checking itself.
  let code = "";
  if (mode === "signin") {
    code = text(body.code, 40).replace(/[\s-]/g, "");
    if (code && !/^(\d{6}|[a-f0-9]{16})$/i.test(code)) {
      return json({ error: "Enter the 6-digit code from your authenticator app." }, 400);
    }
    payload.password += code;
  }
  if (mode === "register") {
    payload.first_name = text(body.first_name, 80);
    payload.last_name = text(body.last_name, 80);
    if (payload.password.length < 8) return json({ error: MESSAGES.nvm_weak_password }, 400);
    // The field WordPress's own sign-up form posts; absent means "no".
    if (body.marketing_consent === true) payload.ogoliv_marketing_consent = "1";
  }
  // Carry the guest basket to the account.
  if (heldCart) payload.cart_token = heldCart;

  let result;
  try {
    result =
      mode === "register"
        ? await bridgeApi("/register", payload, undefined, { form: true })
        : await bridgeApi("/signin", payload);
  } catch (error) {
    if (mode === "signin" && error?.code === "nvm_bad_credentials") {
      if (code) {
        return json(
          { error: "That password or code is not correct. Try the newest code.", twoFactor: true },
          401,
        );
      }
      if (await needsTwoFactorCode(payload.email, payload.password)) {
        return json(
          { error: "Enter the 6-digit code from your authenticator app.", twoFactor: true },
          401,
        );
      }
    }
    return failure(error, "Sign-in is temporarily unavailable. Please try again.");
  }

  if (!result?.auth || !isSessionUser(result.user)) {
    return json({ error: "Sign-in is temporarily unavailable. Please try again." }, 502);
  }

  const res = json({ ok: true, user: result.user });
  if (!setSessionCookies(res, result)) {
    return json({ error: "Sign-in is temporarily unavailable. Please try again." }, 502);
  }

  const accountChanged =
    previousAuth && previousAuth.split("|")[0] !== result.auth.split("|")[0];
  const cartToken = accountChanged ? null : result.cart_token || heldCart;
  if (cartToken) res.cookies.set(TOKEN_COOKIE, cartToken, tokenCookieOptions);
  else clearCartCookies(res);
  rebindCartOwner(res, result.auth);
  return res;
}

async function requireAuth() {
  const jar = await cookies();
  return jar.get(AUTH_COOKIE)?.value || null;
}

export async function POST(request, { params }) {
  const { action } = await params;

  const strict = ["login", "register", "forgot", "reset"].includes(action);
  const limit = rateLimit(`account-${action}:${clientKey(request)}`, {
    max: strict ? 10 : 30,
    windowMs: 60_000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);
  if (!sameOrigin(request)) return forbidden();

  const body = await readJson(request);

  if (action === "login") return signInOrRegister(request, "signin", body);
  if (action === "register") return signInOrRegister(request, "register", body);

  if (action === "forgot") {
    const email = text(body.email, 254);
    if (!email) return json({ error: MESSAGES.nvm_bad_email }, 400);
    try {
      await bridgeApi("/lost-password", { email });
    } catch (error) {
      // Only problems with what was typed are reported; anything else is
      // answered like a success so the form never reveals who has an account.
      if (["nvm_bad_email", "nvm_throttled"].includes(error?.code)) return failure(error);
    }
    return json({
      ok: true,
      message: "If that address has an account, a reset link is on its way.",
    });
  }

  if (action === "reset") {
    const key = text(body.key, 200);
    const login = text(body.login, 200);
    const id = text(body.id, 20);
    const password = String(body.password ?? "");
    if (!key || (!login && !id)) return json({ error: MESSAGES.nvm_bad_reset_key }, 400);
    if (password.length < 8) return json({ error: MESSAGES.nvm_weak_password }, 400);
    if (body.confirm !== undefined && body.confirm !== password) {
      return json({ error: "Passwords do not match." }, 400);
    }
    try {
      const result = await bridgeApi("/reset-password", { key, login, id, new_password: password });
      if (result?.ok !== true) return json({ error: MESSAGES.nvm_bad_reset_key }, 400);
    } catch (error) {
      return failure(error);
    }
    const res = json({ ok: true, message: "Password updated. You can sign in now." });
    clearSessionCookies(res, { clearCart: false });
    return res;
  }

  if (action === "logout") {
    const auth = await requireAuth();
    if (auth) {
      try {
        await bridgeApi("/logout", { auth });
      } catch {
        /* The local session is cleared either way. */
      }
    }
    const res = json({ ok: true });
    clearSessionCookies(res);
    return res;
  }

  /* Everything below needs a signed-in customer. */
  const auth = await requireAuth();
  if (!auth) return json({ error: MESSAGES.nvm_unauthenticated, code: "nvm_unauthenticated" }, 401);

  try {
    if (action === "password") {
      const current = String(body.current_password ?? "");
      const next = String(body.password ?? "");
      if (next.length < 8) return json({ error: MESSAGES.nvm_weak_password }, 400);
      if (body.confirm !== undefined && body.confirm !== next) {
        return json({ error: "Passwords do not match." }, 400);
      }
      const result = await bridgeApi("/me/password", {
        auth,
        current_password: current,
        new_password: next,
      });
      const res = json({ ok: true, message: "Password updated." });
      // WordPress rotates the session when a password changes.
      if (result?.auth) setSessionCookies(res, result);
      return res;
    }

    if (action === "details") {
      const result = await bridgeApi("/me/update", {
        auth,
        first_name: text(body.first_name, 80),
        last_name: text(body.last_name, 80),
        email: text(body.email, 254),
        // WordPress asks for it only when the email address changes.
        current_password: String(body.current_password ?? ""),
      });
      if (body.phone !== undefined) {
        // Phone lives on the billing address in WooCommerce.
        const current = await bridgeReadApi("/me/addresses", { auth }).catch(() => null);
        if (current?.billing) {
          await bridgeApi("/me/address", {
            auth,
            type: "billing",
            fields: { ...current.billing, phone: text(body.phone, 40) },
          }).catch(() => null);
        }
      }
      const res = json({ ok: true, user: result?.user ?? null });
      if (result?.auth) setSessionCookies(res, result);
      return res;
    }

    if (action === "address-save") {
      const type = body.type === "shipping" ? "shipping" : body.type === "billing" ? "billing" : null;
      if (!type) return json({ error: "Unknown address type." }, 400);
      const fields = {};
      for (const key of [
        "first_name",
        "last_name",
        "company",
        "address_1",
        "address_2",
        "city",
        "state",
        "postcode",
        "country",
        "phone",
        "email",
      ]) {
        if (body.fields?.[key] !== undefined) fields[key] = text(body.fields[key], 200);
      }
      await bridgeApi("/me/address", { auth, type, fields });
      return json({ ok: true });
    }
  } catch (error) {
    // A wrong password is a 401 too, but it is not a lost session.
    if (error?.status === 401 && error?.code !== "nvm_bad_password") {
      const res = json({ error: MESSAGES.nvm_unauthenticated, code: "nvm_unauthenticated" }, 401);
      clearSessionCookies(res, { clearCart: false });
      return res;
    }
    return failure(error);
  }

  return json({ error: "Not found." }, 404);
}
