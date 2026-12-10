// Server-only helpers. Never imported by the frontend bundle.
import { createHash, timingSafeEqual } from 'node:crypto';

export const STORE = 'concert-requests';
export const PREFIX = 'requests/';

// Interview MVP: default password lives only in server code; ANALYTICS_PASSWORD overrides it.
const password = () => process.env.ANALYTICS_PASSWORD || 'Supa2005';

export function isAuthorized(req) {
  const h = req.headers.get('authorization') || '';
  if (!h.startsWith('Basic ')) return false;
  let decoded = '';
  try { decoded = Buffer.from(h.slice(6), 'base64').toString('utf8'); } catch { return false; }
  const given = decoded.slice(decoded.indexOf(':') + 1);
  const a = createHash('sha256').update(given).digest();
  const b = createHash('sha256').update(password()).digest();
  return timingSafeEqual(a, b);
}

export const PRIVATE_HEADERS = {
  'Cache-Control': 'no-store, private',
  'X-Robots-Tag': 'noindex, nofollow',
};

export const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extra },
  });

export const unauthorized = () =>
  new Response('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="DNW analytics", charset="UTF-8"', ...PRIVATE_HEADERS },
  });

export const sha = (s) => createHash('sha256').update(s).digest('hex');
