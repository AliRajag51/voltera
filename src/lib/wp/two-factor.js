import "server-only";
import { wcRest, WP_URL } from "./store-api";
import { serverHeader } from "./server-header";

/*
 * Does this failed sign-in only need a two-factor code?
 *
 * WordPress answers every failed sign-in the same way, so the sign-in form
 * cannot tell "wrong password" from "right password, code missing". Wordfence's
 * own login page asks its public "wordfence_ls_authenticate" check, and so does
 * this. It says yes only after the correct password, so the form never reveals
 * which accounts belong to staff.
 *
 * That check counts as another failed attempt when the password is wrong, and
 * Wordfence locks an address out after too many. It is therefore made only for
 * staff accounts; customers never cause one.
 */

const STAFF_ROLES = ["administrator", "shop_manager"];
const STAFF_CACHE_SECONDS = 600;
const TIMEOUT_MS = 15_000;

async function isStaff(login) {
  const wanted = login.toLowerCase();
  const lists = await Promise.all(
    STAFF_ROLES.map((role) =>
      wcRest(`/customers?role=${role}&per_page=100&_fields=email,username`, {
        revalidate: STAFF_CACHE_SECONDS,
      }),
    ),
  );
  return lists.some(({ data }) =>
    (Array.isArray(data) ? data : []).some((user) =>
      [user?.email, user?.username].some((value) => String(value || "").toLowerCase() === wanted),
    ),
  );
}

export async function needsTwoFactorCode(login, password) {
  try {
    if (!(await isStaff(login))) return false;
    const res = await fetch(`${WP_URL}/wp-admin/admin-ajax.php`, {
      method: "POST",
      headers: serverHeader(),
      body: new URLSearchParams({
        action: "wordfence_ls_authenticate",
        log: login,
        pwd: password,
      }),
      cache: "no-store",
      // The host answers some logins with a redirect to an outside warning page.
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = await res.json();
    return data?.two_factor_required === true;
  } catch {
    // Unknown: the ordinary "did not match" answer stands.
    return false;
  }
}
