import { useCallback, useEffect, useState } from 'react';

const API = '/analytics/api/concert-demand';
const fmt = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Global, server-side data from Netlify Blobs (all browsers and devices), behind Basic Auth.
export default function ConcertDemand() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [state, setState] = useState('loading');

  const qs = new URLSearchParams({ ...(from && { from }), ...(to && { to }) }).toString();

  const load = useCallback(async () => {
    setState('loading');
    try {
      const res = await fetch(`${API}${qs ? `?${qs}` : ''}`, { cache: 'no-store', credentials: 'same-origin' });
      if (res.status === 401) return setState('unauthorized');
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setState('ready');
    } catch {
      setState('error');
    }
  }, [qs]);

  useEffect(() => { load(); }, [load]);

  const max = data?.cities?.[0]?.count || 0;

  return (
    <section className="dash__block" aria-labelledby="cdi-title">
      <h2 id="cdi-title">Concert Demand Intelligence</h2>
      <p className="dash__badge dash__badge--global">Global · server data from all visitors (Netlify Blobs)</p>
      <p className="dash__note">
        Real "Bring DNW to Your City" submissions stored on the server, one per fan per city. Unlike the sections below,
        this is not limited to this browser. Dates are in UTC.
      </p>

      <div className="dash__filters">
        <label className="field"><span>From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field"><span>To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
        <button type="button" className="btn btn--ghost" onClick={load} disabled={state === 'loading'}>
          {state === 'loading' ? 'Loading…' : 'Refresh'}
        </button>
        <a className="btn btn--primary" href={`${API}?${new URLSearchParams({ format: 'csv', ...(from && { from }), ...(to && { to }) })}`}>
          Export CSV
        </a>
        {(from || to) && <button type="button" className="show__link" onClick={() => { setFrom(''); setTo(''); }}>Clear dates</button>}
      </div>

      {state === 'unauthorized' && <p className="status status--error" role="alert">Not authorised. Reload the page and sign in.</p>}
      {state === 'error' && <p className="status status--error" role="alert">Could not load server data. Try Refresh.</p>}

      {data && (
        <>
          <div className="dash__kpis">
            <div className="dash__kpi dash__kpi--star"><span>Total requests</span><strong>{data.total}</strong></div>
            <div className="dash__kpi"><span>Unique cities</span><strong>{data.uniqueCities}</strong></div>
            <div className="dash__kpi">
              <span>Most requested</span>
              <strong className="dash__kpi-text">{data.top ? data.top.city : '—'}</strong>
              {data.top && <small>{data.top.count} request{data.top.count === 1 ? '' : 's'}</small>}
            </div>
          </div>

          <h3 className="dash__sub">Requests by city</h3>
          {data.cities.length === 0 ? (
            <p className="dash__note">No requests in this period.</p>
          ) : (
            <ul className="dash__bars">
              {data.cities.map((c) => (
                <li key={c.city}>
                  <span className="dash__bar-label">{c.city}</span>
                  <span className="dash__bar" aria-hidden="true"><span style={{ width: `${(c.count / max) * 100}%` }} /></span>
                  <span className="dash__bar-n">{c.count} · {((c.count / data.total) * 100).toFixed(0)}%</span>
                </li>
              ))}
            </ul>
          )}

          <h3 className="dash__sub">Recent submissions</h3>
          {data.recent.length === 0 ? (
            <p className="dash__note">None yet.</p>
          ) : (
            <table className="dash__table">
              <thead><tr><th>When</th><th>City</th><th>Source</th></tr></thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.id}><td>{fmt(r.createdAt)}</td><td>{r.city}{r.custom ? ' (typed)' : ''}</td><td>{r.source}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="dash__note">Updated {fmt(data.generatedAt)}. Showing the latest {data.recent.length} of {data.total}.</p>
        </>
      )}
    </section>
  );
}
