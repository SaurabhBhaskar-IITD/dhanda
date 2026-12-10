// HTTP Basic Auth for /analytics and every subpath (page + API). Password never reaches the client.
const PASSWORD = () => Netlify.env.get('ANALYTICS_PASSWORD') || 'Supa2005';

async function digest(s: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}

async function authorized(req: Request) {
  const h = req.headers.get('authorization') || '';
  if (!h.startsWith('Basic ')) return false;
  let decoded = '';
  try { decoded = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), (c) => c.charCodeAt(0))); } catch { return false; }
  const [a, b] = await Promise.all([digest(decoded.slice(decoded.indexOf(':') + 1)), digest(PASSWORD())]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const LOGOUT_COOKIE = 'dnw_analytics_lo';
const challenge = (extra: Record<string, string> = {}) =>
  new Response('Authentication required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="DNW analytics", charset="UTF-8"',
      'Cache-Control': 'no-store, private',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extra,
    },
  });

export default async (req: Request, context: { next: () => Promise<Response> }) => {
  // Logout, step 1: the page sends throwaway 'logout' credentials here. A realm challenge followed by
  // 200 makes the browser replace the cached password for this realm with the throwaway pair.
  // Step 2: a logged-out cookie forces one fresh password prompt on the next visit, even in browsers
  // that keep the old password cached.
  if (new URL(req.url).pathname.replace(/\/+$/, '') === '/analytics/logout') {
    let user = '';
    try { user = atob((req.headers.get('authorization') || '').replace(/^Basic /, '')).split(':')[0]; } catch { /* none */ }
    if (user !== 'logout') return challenge();
    return new Response('Logged out', {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow',
        'Set-Cookie': `${LOGOUT_COOKIE}=1; Path=/analytics; Max-Age=86400; HttpOnly; Secure; SameSite=Strict`,
      },
    });
  }
  if ((req.headers.get('cookie') || '').split(/;\s*/).includes(`${LOGOUT_COOKIE}=1`)) {
    // Reject whatever is cached once and clear the flag, so the next request is the prompt's answer.
    return challenge({ 'Set-Cookie': `${LOGOUT_COOKIE}=; Path=/analytics; Max-Age=0; HttpOnly; Secure; SameSite=Strict` });
  }
  if (!(await authorized(req))) return challenge();
  const res = await context.next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'no-store, private');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
};

export const config = { path: ['/analytics', '/analytics/*'] };
