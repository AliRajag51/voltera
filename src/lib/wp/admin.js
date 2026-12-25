import "server-only";
import { wcRest } from "./store-api";
import { resolveSession } from "./session";

/*
 * Is this visitor a WordPress administrator?
 *
 * WordPress confirms the session, then the account's id is looked up in the
 * administrators WordPress lists. Nothing the browser sends is trusted, and
 * any doubt (an outage, an odd answer) means no.
 *
 * Returns "guest" (nobody signed in), "admin" or "denied".
 */

// Short, so someone who stops being an administrator loses access quickly.
const ADMIN_CACHE_SECONDS = 60;

/** Is this account among the administrators WordPress lists? Throws if it cannot say. */
export async function isAdministrator(id) {
  const { data } = await wcRest("/customers?role=administrator&per_page=100&_fields=id", {
    revalidate: ADMIN_CACHE_SECONDS,
  });
  if (!Array.isArray(data)) throw new Error("WordPress did not list the administrators.");
  return data.some((user) => Number(user?.id) === id);
}

export async function adminAccess() {
  const session = await resolveSession();
  if (session.status === "guest") return "guest";
  const id = Number(session.user?.id);
  if (session.status !== "member" || !Number.isInteger(id) || id <= 0) return "denied";

  try {
    return (await isAdministrator(id)) ? "admin" : "denied";
  } catch {
    return "denied";
  }
}
