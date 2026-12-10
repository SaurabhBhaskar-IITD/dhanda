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

export default async (req: Request, context: { next: () => Promise<Response> }) => {
  if (!(await authorized(req))) {
    return new Response('Authentication required', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="DNW analytics", charset="UTF-8"',
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  }
  const res = await context.next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'no-store, private');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
};

export const config = { path: ['/analytics', '/analytics/*'] };
