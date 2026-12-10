/*
 * One-time "show the welcome popup" flag, set when a customer registers here
 * and used up the moment the popup is shown. Storage can be blocked; the popup
 * is then simply not shown.
 */
const KEY = "voltera-welcome-pending";

export function queueWelcome() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {}
}

/** True once, for a visitor who has just registered. */
export function takeWelcome() {
  try {
    if (localStorage.getItem(KEY) !== "1") return false;
    localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
