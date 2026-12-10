import { useEffect, useMemo, useState } from 'react';
import {
  readEvents, clearEvents, getSessionId, getVisitorId, getFirstTouchUtm,
  EVENT_NAMES, ENGAGED_EVENTS, CONVERSION_EVENTS, MAX_EVENTS, hasProductionAnalytics, getConsent,
} from '../lib/analytics.js';
import { TRACKS } from '../data.js';
import ConcertDemand from './ConcertDemand.jsx';

const pct = (num, den) => (den > 0 ? `${((num / den) * 100).toFixed(1)}%` : '—');
const titleOf = (id) => TRACKS.find((t) => t.id === id)?.title || id;

// Monday 00:00 local time of the week containing ts.
function weekStart(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
const fmtDay = (ts) => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function tally(list, keyFn) {
  const m = new Map();
  list.forEach((e) => {
    const k = keyFn(e);
    if (k) m.set(k, (m.get(k) || 0) + 1);
  });
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// Distinct visitors per key (so one visitor clicking ten times counts once).
function tallyVisitors(list, keyFn) {
  const m = new Map();
  list.forEach((e) => {
    const k = keyFn(e);
    if (!k) return;
    if (!m.has(k)) m.set(k, new Set());
    m.get(k).add(e.visitor);
  });
  return [...m.entries()].map(([k, s]) => [k, s.size]).sort((a, b) => b[1] - a[1]);
}

function compute(all) {
  // Events recorded before visitor IDs existed cannot be attributed to a visitor; they are excluded, not guessed.
  const list = all.filter((e) => e.visitor);
  const visitors = new Set(list.map((e) => e.visitor));
  const engaged = new Set(list.filter((e) => ENGAGED_EVENTS.includes(e.name)).map((e) => e.visitor));
  const converted = new Set(list.filter((e) => CONVERSION_EVENTS.includes(e.name)).map((e) => e.visitor));

  // Acquisition: first recorded source per visitor.
  const firstSource = new Map();
  [...list].sort((a, b) => a.ts - b.ts).forEach((e) => {
    if (!firstSource.has(e.visitor)) firstSource.set(e.visitor, e.first_source || e.source || 'unknown');
  });
  const firstCounts = new Map(tally([...firstSource.values()].map((s) => ({ s })), (x) => x.s));
  const sessionSource = new Map();
  list.forEach((e) => { if (!sessionSource.has(e.session)) sessionSource.set(e.session, e.source || 'unknown'); });
  const sessionCounts = new Map(tally([...sessionSource.values()].map((s) => ({ s })), (x) => x.s));
  const sources = [...new Set([...firstCounts.keys(), ...sessionCounts.keys()])]
    .map((k) => [k, firstCounts.get(k) || 0, sessionCounts.get(k) || 0])
    .sort((a, b) => b[1] - a[1] || b[2] - a[2]);

  const now = Date.now();
  const thisWeek = weekStart(now);
  const weeks = [0, 1, 2, 3].map((i) => {
    const start = new Date(thisWeek);
    start.setDate(start.getDate() - 7 * i);
    const from = start.getTime();
    const end = new Date(from);
    end.setDate(end.getDate() + 7);
    const to = end.getTime();
    const inWeek = list.filter((e) => e.ts >= from && e.ts < to);
    return {
      from,
      to,
      waef: new Set(inWeek.filter((e) => ENGAGED_EVENTS.includes(e.name)).map((e) => e.visitor)).size,
      visitors: new Set(inWeek.map((e) => e.visitor)).size,
    };
  });

  // Retention: visitors seen in 2+ sessions. Activation: visitors whose first session had a meaningful action.
  const sessionsBy = new Map();
  list.forEach((e) => { if (!sessionsBy.has(e.visitor)) sessionsBy.set(e.visitor, new Set()); sessionsBy.get(e.visitor).add(e.session); });
  const returning = [...sessionsBy.values()].filter((s) => s.size > 1).length;
  const firstSession = new Map();
  [...list].sort((a, b) => a.ts - b.ts).forEach((e) => { if (!firstSession.has(e.visitor)) firstSession.set(e.visitor, e.session); });
  const activated = new Set(list.filter((e) => ENGAGED_EVENTS.includes(e.name) && firstSession.get(e.visitor) === e.session).map((e) => e.visitor)).size;

  return {
    list,
    returning,
    activated,
    legacy: all.length - list.length,
    visitors: visitors.size,
    engaged: engaged.size,
    converted: converted.size,
    sources,
    weeks,
    songs: tally(list.filter((e) => e.name === 'poll_vote' || e.name === 'music_click'), (e) => e.track_id)
      .map(([id]) => [
        titleOf(id),
        list.filter((e) => e.name === 'poll_vote' && e.track_id === id).length,
        list.filter((e) => e.name === 'music_click' && e.track_id === id).length,
      ])
      .sort((a, b) => b[1] + b[2] - (a[1] + a[2])),
    cities: tallyVisitors(list.filter((e) => e.name === 'city_request'), (e) => e.city),
    counts: EVENT_NAMES.map((n) => [n, list.filter((e) => e.name === n).length]),
    shareFunnel: (() => {
      const n = (name, f = () => true) => list.filter((e) => e.name === name && f(e)).length;
      const cards = n('fan_card_create');
      const attempts = n('share_click');
      return [
        ['Fan cards created', cards, '—'],
        ['Card downloads (not shares)', n('fan_card_download'), pct(n('fan_card_download'), cards)],
        ['Share attempts (all channels)', attempts, pct(attempts, cards)],
        ...['whatsapp', 'web_share', 'clipboard', 'referral_link'].map((c) => [`· attempts via ${c}`, n('share_click', (e) => e.channel === c), '']),
        ['Native shares completed', n('share_complete'), pct(n('share_complete'), n('share_click', (e) => e.channel === 'web_share'))],
        ['Referred visits (sessions)', n('referred_visit'), pct(n('referred_visit'), attempts)],
      ];
    })(),
    ctas: tally(list.filter((e) => e.name === 'cta_click'), (e) => e.cta),
  };
}

function Kpi({ label, value, hint, star }) {
  return (
    <div className={`dash__kpi${star ? ' dash__kpi--star' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

function Table({ head, rows, empty }) {
  if (!rows.length) return <p className="dash__note">{empty}</p>;
  return (
    <table className="dash__table">
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export default function Dashboard() {
  const [events, setEvents] = useState(readEvents);
  const [confirm, setConfirm] = useState(false);
  const session = getSessionId();
  const visitor = getVisitorId();

  useEffect(() => {
    document.title = 'Analytics (browser-local) | DNW prototype';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    const onTrack = () => setEvents(readEvents());
    window.addEventListener('dnw:track', onTrack);
    window.addEventListener('storage', onTrack);
    return () => {
      window.removeEventListener('dnw:track', onTrack);
      window.removeEventListener('storage', onTrack);
      robots.remove();
    };
  }, []);

  const m = useMemo(() => compute(events), [events]);

  // HTTP Basic Auth has no real logout: replace the browser's cached password with throwaway credentials.
  const logout = () => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/analytics/logout', true, 'logout', 'logout');
    xhr.onloadend = () => window.location.replace('/');
    xhr.send();
  };
  const utm = getFirstTouchUtm();
  const [cur, ...prev] = m.weeks;

  return (
    <div className="dash">
      <header className="dash__head">
        <p className="eyebrow">Internal · prototype</p>
        <h1>Analytics</h1>
        <p className="dash__badge">Mixed: global server data + browser-local data, clearly labelled</p>
        <p className="dash__note">
          Concert Demand Intelligence uses real server-side submissions from all visitors. Every other number is computed from events recorded in <strong>this browser's localStorage</strong>. Nothing is
          estimated, sampled or fabricated, and nothing is sent to a server. Other people's visits are not visible here, so
          unique visitors will normally be 1 per browser.
        </p>
        <p className="dash__note">
          Production analytics:{' '}
          {hasProductionAnalytics()
            ? 'GA4 is configured (VITE_GA4_ID). Cross-visitor numbers live in the GA4 property, not on this page.'
            : 'not configured. Set VITE_GA4_ID (GA4) or add a backend to aggregate events across visitors.'}
        </p>
        <p className="dash__note">
          Visitor ID <code>{visitor}</code> · Session ID <code>{session}</code> · First-touch:{' '}
          {utm ? Object.entries(utm).filter(([k]) => k.startsWith('utm_') || k === 'ref').map(([k, v]) => `${k}=${v}`).join(' · ') : 'none captured'}
        </p>
        <p className="dash__note">
          Analytics consent in this browser: <strong>{getConsent() === 'granted' ? 'allowed (local + GA4 if configured)' : getConsent() === 'denied' ? 'declined (nothing recorded)' : 'not chosen (local only)'}</strong>.
        </p>
        <nav className="dash__nav">
          <a href="/">Back to site</a>
          <button type="button" className="btn btn--ghost dash__logout" onClick={logout}>Log out</button>
        </nav>
      </header>

      <ConcertDemand />

      <p className="dash__badge">Everything below: browser-local data · this browser only</p>

      <section className="dash__block" aria-labelledby="ns-title">
        <h2 id="ns-title">North Star · Weekly Active Engaged Fans</h2>
        <p className="dash__note">
          Unique visitors who did at least one meaningful action this week (Mon–Sun): {ENGAGED_EVENTS.join(', ')}.
          Page views and mood filters alone do not count.
        </p>
        <div className="dash__kpis">
          <Kpi star label="WAEF this week" value={cur.waef} hint={`${fmtDay(cur.from)} – ${fmtDay(cur.to - 1)}`} />
          <Kpi label="Unique visitors" value={m.visitors} hint="all stored events" />
          <Kpi label="Engaged visitors" value={m.engaged} hint="≥1 meaningful action" />
          <Kpi label="Engagement rate" value={pct(m.engaged, m.visitors)} hint="engaged / unique" />
          <Kpi label="Conversion rate" value={pct(m.converted, m.visitors)} hint="listen, ticket, calendar, follow or crew / unique" />
          <Kpi label="Activation rate" value={pct(m.activated, m.visitors)} hint="meaningful action in first session" />
          <Kpi label="Return rate" value={pct(m.returning, m.visitors)} hint="visitors with 2+ sessions" />
        </div>
        <h3 className="dash__sub">Previous weeks</h3>
        <Table
          head={['Week', 'WAEF', 'Visitors']}
          rows={prev.map((w) => [`${fmtDay(w.from)} – ${fmtDay(w.to - 1)}`, w.waef, w.visitors])}
          empty=""
        />
      </section>

      <section className="dash__block dash__grid2">
        <div>
          <h2>Acquisition sources</h2>
          <p className="dash__note">First-touch source per visitor, and the source each session started from (utm_source, referrer host or direct).</p>
          <Table head={['Source', 'First-touch visitors', 'Sessions']} rows={m.sources} empty="No visits recorded yet." />
        </div>
        <div>
          <h2>Requested cities (this browser)</h2>
          <p className="dash__note">Distinct visitors per city in this browser. Global demand is in Concert Demand Intelligence above.</p>
          <Table head={['City', 'Requests']} rows={m.cities} empty="No city requests yet." />
        </div>
      </section>

      <section className="dash__block">
        <h2>Sharing &amp; referrals</h2>
        <p className="dash__note">
          Downloads and share attempts are intent, not confirmed shares. Only the native share sheet confirms completion.
          Referred visits are logged when someone lands on a shared link; a sharer's own visits arrive in their browser, so
          cross-device referrals appear only in GA4 or a backend.
        </p>
        <Table head={['Step', 'Count', 'Rate']} rows={m.shareFunnel} empty="" />
        <h3 className="dash__sub">Post-action CTA clicks</h3>
        <Table head={['CTA', 'Clicks']} rows={m.ctas} empty="No CTA clicks yet." />
      </section>

      <section className="dash__block">
        <h2>Popular songs</h2>
        <Table head={['Track', 'Votes', 'Music clicks']} rows={m.songs} empty="No votes or music clicks yet." />
      </section>

      <section className="dash__block">
        <h2>Event counts</h2>
        <p className="dash__note">
          {m.list.length} attributable events kept (max {MAX_EVENTS}, oldest dropped).
          {m.legacy > 0 && ` ${m.legacy} older events without a visitor ID are excluded.`}
        </p>
        <Table head={['Event', 'Count']} rows={m.counts} empty="" />
      </section>

      <section className="dash__block">
        <h2>Reset</h2>
        {!confirm ? (
          <button type="button" className="btn btn--ghost" onClick={() => setConfirm(true)}>Clear stored events</button>
        ) : (
          <div className="dash__confirm">
            <p>This deletes all locally stored events in this browser. It cannot be undone.</p>
            <button type="button" className="btn btn--primary" onClick={() => { clearEvents(); setEvents([]); setConfirm(false); }}>Yes, clear events</button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        )}
      </section>
    </div>
  );
}
