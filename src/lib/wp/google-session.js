import "server-only";
import { bridgeApi } from "./store-api";
import {
  AUTH_COOKIE,
  TOKEN_COOKIE,
  tokenCookieOptions,
  cartOwnerMatches,
  clearCartCookies,
  isSessionUser,
  rebindCartOwner,
  setSessionCookies,
} from "./session";

/** The basket this browser holds, only if it belongs to whoever is signed in. */
function heldCart(jar) {
  const auth = jar.get(AUTH_COOKIE)?.value || null;
  return cartOwnerMatches(jar, auth)
    ? jar.get(TOKEN_COOKIE)?.value || null
    : null;
}

/**
 * Hand Google's ID token to WordPress. Sent as a form because WordPress's
 * registration hooks read the marketing choice from $_POST, as in /register.
 */
export function googleSignIn(
  jar,
  idToken,
  { consent = false, password = "" } = {},
) {
  const payload = { id_token: idToken };
  const cart = heldCart(jar);
  if (cart) payload.cart_token = cart;
  if (consent) payload.ogoliv_marketing_consent = "1";
  if (password) payload.password = password;
  return bridgeApi("/google", payload, 25_000, { form: true });
}

/** Store the session and cart, by the same rules as a password sign-in. */
export function applyGoogleSession(res, jar, result) {
  if (!isSessionUser(result?.user) || !setSessionCookies(res, result))
    return false;
  const previous = jar.get(AUTH_COOKIE)?.value || null;
  const accountChanged =
    previous && previous.split("|")[0] !== result.auth.split("|")[0];
  const cart = accountChanged ? null : result.cart_token || heldCart(jar);
  if (cart) res.cookies.set(TOKEN_COOKIE, cart, tokenCookieOptions);
  else clearCartCookies(res);
  rebindCartOwner(res, result.auth);
  return true;
}
