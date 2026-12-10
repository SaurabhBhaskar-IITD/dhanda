// Protected endpoint: GET /analytics/api/concert-demand[?from&to&format=csv], DELETE ?id= (remove spam/test).
import { getStore } from '@netlify/blobs';
import { STORE, PREFIX, isAuthorized, unauthorized, json, PRIVATE_HEADERS } from '../lib/shared.mjs';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

async function loadAll(store) {
  const keys = [];
  for await (const page of store.list({ prefix: PREFIX, paginate: true })) keys.push(...page.blobs.map((b) => b.key));
  const out = [];
  for (let i = 0; i < keys.length; i += 50) {
    const batch = await Promise.all(keys.slice(i, i + 50).map((k) => store.get(k, { type: 'json' }).then((r) => r && { ...r, key: k })));
    out.push(...batch.filter(Boolean));
  }
  return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export default async (req) => {
  if (!isAuthorized(req)) return unauthorized();
  const url = new URL(req.url);
  const store = getStore({ name: STORE, consistency: 'strong' });

  if (req.method === 'DELETE') {
    const id = url.searchParams.get('id') || '';
    if (!/^[0-9a-f-]{36}$/.test(id)) return json(400, { error: 'invalid_id' }, PRIVATE_HEADERS);
    const rec = (await loadAll(store)).find((r) => r.id === id);
    if (!rec) return json(404, { error: 'not_found' }, PRIVATE_HEADERS);
    await store.delete(rec.key);
    return json(200, { ok: true, deleted: id }, PRIVATE_HEADERS);
  }
  if (req.method !== 'GET') return json(405, { error: 'method_not_allowed' }, PRIVATE_HEADERS);

  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  if ((from && !DAY.test(from)) || (to && !DAY.test(to))) return json(400, { error: 'invalid_date' }, PRIVATE_HEADERS);

  const rows = (await loadAll(store)).filter((r) => {
    const d = r.createdAt.slice(0, 10);
    return (!from || d >= from) && (!to || d <= to);
  });

  if (url.searchParams.get('format') === 'csv') {
    const lines = [['id', 'city', 'custom_city', 'source', 'created_at_utc'].join(',')]
      .concat(rows.map((r) => [r.id, r.city, r.custom, r.source, r.createdAt].map(csvCell).join(',')));
    return new Response(lines.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="dnw-concert-requests${from ? `-from-${from}` : ''}${to ? `-to-${to}` : ''}.csv"`,
        ...PRIVATE_HEADERS,
      },
    });
  }

  const counts = new Map();
  rows.forEach((r) => counts.set(r.city, (counts.get(r.city) || 0) + 1));
  const cities = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([city, count]) => ({ city, count }));
  return json(200, {
    total: rows.length,
    uniqueCities: cities.length,
    top: cities[0] || null,
    cities,
    recent: rows.slice(0, 25).map(({ key, ...r }) => r),
    generatedAt: new Date().toISOString(),
    filter: { from: from || null, to: to || null },
  }, PRIVATE_HEADERS);
};

export const config = { path: '/analytics/api/concert-demand' };
