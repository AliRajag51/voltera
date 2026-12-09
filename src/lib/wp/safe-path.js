/**
 * Only ever accept a same-origin relative path.
 *
 * Blocks open redirects: "//evil.com" and "/\evil.com" are both treated as
 * absolute URLs by browsers, and a path is the only thing we ever want here.
 */
export function safePath(path, fallback = '/') {
  if (typeof path !== 'string') return fallback;

  const value = path.trim();

  if (!value.startsWith('/')) return fallback;
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback;
  if (/[\r\n]/.test(value)) return fallback;

  return value;
}
