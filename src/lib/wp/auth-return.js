import { randomBytes, timingSafeEqual } from 'node:crypto';

export const AUTH_STATE_COOKIE = 'nvm_auth_state';
export const authStateCookieOptions = {
  httpOnly: true, secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax', path: '/api/auth', maxAge: 120,
};
export const validAuthCode = (value) => typeof value === 'string' && /^[a-f0-9]{48}$/.test(value);
export const newAuthState = () => randomBytes(32).toString('hex');
export function matchingAuthState(incoming, held) {
  if (typeof incoming !== 'string' || typeof held !== 'string'
      || !/^[a-f0-9]{64}$/.test(incoming) || !/^[a-f0-9]{64}$/.test(held)) return false;
  return timingSafeEqual(Buffer.from(incoming, 'hex'), Buffer.from(held, 'hex'));
}

export function authReturnTarget(intent, state, frontend) {
  const configured = process.env.WOOCOMMERCE_URL;
  if (!configured) throw new Error('WordPress URL is not configured');
  const target = new URL(`${configured.replace(/\/$/, '')}/`);
  if (target.username || target.password || target.search || target.hash
      || !['https:', 'http:'].includes(target.protocol)
      || (process.env.NODE_ENV === 'production' && target.protocol !== 'https:')) {
    throw new Error('WordPress URL is invalid');
  }
  target.searchParams.set('nvm-auth-return', '1');
  target.searchParams.set('auth_version', '2');
  target.searchParams.set('intent', intent);
  target.searchParams.set('state', state);
  target.searchParams.set('frontend', frontend);
  return target;
}
