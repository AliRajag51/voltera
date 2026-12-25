/**
 * Only ever accept a same-origin relative path.
 *
 * Blocks open redirects: "//evil.com" and "/\evil.com" are both treated as
 * absolute URLs by browsers, and a path is the only thing we ever want here.
 * Browsers also drop tabs and line breaks, so "/<tab>/evil.com" is the same
 * trick; the value is therefore parsed the way a browser would parse it.
 * Used on the server and in the browser.
 */
export function safePath(path, fallback = '/') {
  if (typeof path !== 'string') return fallback;

  const value = path.trim();

  if (!value.startsWith('/')) return fallback;
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback;
  if (/[\t\r\n]/.test(value)) return fallback;
  try {
    const url = new URL(value, 'https://local.invalid');
    if (url.origin !== 'https://local.invalid' || url.pathname.startsWith('//')) return fallback;
  } catch {
    return fallback;
  }

  return value;
}
