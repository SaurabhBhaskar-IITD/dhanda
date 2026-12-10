// Public endpoint: POST /api/city-request. One blob per submission (no shared document to overwrite).
import { getStore } from '@netlify/blobs';
import { randomUUID } from 'node:crypto';
import { STORE, PREFIX, json, sha } from '../lib/shared.mjs';

const LISTED = new Set([
  'Delhi NCR', 'Chandigarh', 'Rohtak', 'Hisar', 'Jaipur', 'Lucknow',
  'Mumbai', 'Pune', 'Bengaluru', 'Kolkata', 'Dharamshala',
]);
const CITY_RE = /^[\p{L} .'-]{2,40}$/u;
const NO_STORE = { 'Cache-Control': 'no-store' };

const clean = (v, max) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, p, c) => p + c.toUpperCase());

export default async (req, context) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' }, { Allow: 'POST', ...NO_STORE });
  const len = Number(req.headers.get('content-length') || 0);
  if (len > 2048) return json(413, { error: 'too_large' }, NO_STORE);

  let body;
  try { body = await req.json(); } catch { return json(400, { error: 'invalid_json' }, NO_STORE); }

  // Spam protection: honeypot field and minimum time on page.
  if (clean(body.website, 100)) return json(400, { error: 'rejected' }, NO_STORE);
  const elapsed = Number(body.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < 1500) return json(400, { error: 'too_fast' }, NO_STORE);

  const custom = body.custom === true;
  let city = clean(body.city, 40);
  if (custom) {
    if (!CITY_RE.test(city)) return json(422, { error: 'invalid_city' }, NO_STORE);
    city = titleCase(city);
  } else if (!LISTED.has(city)) {
    return json(422, { error: 'invalid_city' }, NO_STORE);
  }
  const client = clean(body.clientId, 64).replace(/[^a-zA-Z0-9]/g, '');
  const source = clean(body.source, 60).toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'direct';

  const store = getStore({ name: STORE, consistency: 'strong' });
  const ip = context.ip || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  const salt = process.env.REQUEST_SALT || 'dnw-mvp-salt';
  const ipHash = sha(`${salt}|${ip}`); // IP is hashed, never stored raw.

  // Rate limit: 10 submissions per IP per hour (best effort).
  const hour = new Date().toISOString().slice(0, 13);
  const rlKey = `ratelimit/${ipHash.slice(0, 24)}-${hour}`;
  const used = Number((await store.get(rlKey)) || 0);
  if (used >= 10) return json(429, { error: 'rate_limited' }, NO_STORE);
  await store.set(rlKey, String(used + 1));

  // Duplicate prevention: one request per city per browser (or per network if no browser ID).
  const dedupeKey = `dedupe/${sha(`${salt}|${client || ipHash}|${city.toLowerCase()}`).slice(0, 40)}`;
  const prior = await store.get(dedupeKey, { type: 'json' });
  if (prior) return json(409, { error: 'duplicate', id: prior.id, city }, NO_STORE);

  const createdAt = new Date().toISOString();
  const id = randomUUID();
  const record = { id, city, custom, source, createdAt };
  await store.setJSON(`${PREFIX}${createdAt}-${id}`, record);
  await store.setJSON(dedupeKey, { id, createdAt });

  // Read back (strong consistency) so the client only shows success once storage is confirmed.
  const saved = await store.get(`${PREFIX}${createdAt}-${id}`, { type: 'json' });
  if (!saved || saved.id !== id) return json(500, { error: 'not_persisted' }, NO_STORE);
  return json(201, { ok: true, id, city, createdAt }, NO_STORE);
};

export const config = { path: '/api/city-request' };
