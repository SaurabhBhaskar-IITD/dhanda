import { useRef, useState } from 'react';
import { CITIES } from '../data.js';
import { track, getVisitorId, getSessionSource } from '../lib/analytics.js';
import NextStep from './NextStep.jsx';

const KEY = 'dnw_city_requests_v1';

function loadRequests() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export default function CityRequest() {
  const [selected, setSelected] = useState('');
  const [requests, setRequests] = useState(loadRequests);
  const [status, setStatus] = useState(null);
  const lastSubmitted = useRef('');
  const [other, setOther] = useState('');
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  const honeypot = useRef(null);
  const mountedAt = useRef(Date.now());

  // "Other" lets diaspora and smaller-town fans name their own city.
  const target = selected === 'Other' ? other.trim().replace(/\s+/g, ' ') : selected;
  const validOther = /^[\p{L} .'-]{2,40}$/u.test(target);
  const alreadyRequested = target && requests[target];

  const submit = async (e) => {
    e.preventDefault();
    if (busy.current) return; // in-flight lock: no duplicate submissions
    if (!selected) {
      setStatus({ type: 'error', text: 'Pick a city first.' });
      return;
    }
    if (selected === 'Other' && !validOther) {
      setStatus({ type: 'error', text: 'Type your city name (2 to 40 letters).' });
      return;
    }
    // Ignore an accidental second click so the success message stays visible.
    if (lastSubmitted.current === target) return;
    if (loadRequests()[target]) {
      setStatus({ type: 'info', text: `${target} is already on your list from this device.` });
      return;
    }
    busy.current = true;
    setSending(true);
    setStatus({ type: 'info', text: `Sending your request for ${target}…` });
    try {
      const res = await fetch('/api/city-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: target,
          custom: selected === 'Other',
          clientId: getVisitorId(),
          source: getSessionSource(),
          website: honeypot.current?.value || '',
          elapsedMs: Date.now() - mountedAt.current,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201 || res.status === 409) {
        const city = data.city || target;
        const current = loadRequests();
        current[city] = data.createdAt || new Date().toISOString();
        try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* marks only */ }
        setRequests(current);
        lastSubmitted.current = city;
        if (res.status === 201) {
          // GA4 gets the listed city only; typed cities are sent as "Other" (free text stays private).
          track('city_request', { city: selected === 'Other' ? 'Other' : city, custom: selected === 'Other' });
          setStatus({ type: 'success', text: `Request saved for ${city}. Thank you. Your vote now counts toward real demand; no tour has been announced.` });
        } else {
          setStatus({ type: 'info', text: `You have already requested ${city}. Each fan counts once per city.` });
        }
      } else if (res.status === 429) {
        setStatus({ type: 'error', text: 'Too many requests from your network. Please try again in an hour.' });
      } else if (res.status === 422) {
        setStatus({ type: 'error', text: 'That city name was not accepted. Use letters only.' });
      } else {
        setStatus({ type: 'error', text: 'Your request was not saved. Please try again.' });
      }
    } catch {
      setStatus({ type: 'error', text: 'Network error: your request was not saved. Check your connection and try again.' });
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  const mine = Object.keys(requests);

  return (
    <section className="section section--tint" id="city" aria-labelledby="city-title">
      <header className="section-head">
        <span className="section-num">03</span>
        <h2 id="city-title">Bring DNW to Your City</h2>
        <p>Tell us where you want a show. Every fan counts once per city.</p>
      </header>

      <form className="city" onSubmit={submit} noValidate>
        {/* Honeypot: hidden from people, filled by bots. */}
        <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
        <fieldset className="city__grid">
          <legend className="visually-hidden">Choose a city</legend>
          {CITIES.map((c) => (
            <button
              key={c}
              type="button"
              className="chip"
              aria-pressed={selected === c}
              onClick={() => { setSelected(c); setStatus(null); }}
            >
              {c}
              {requests[c] ? <span className="chip__done"> ✓</span> : null}
            </button>
          ))}
        </fieldset>

        {selected === 'Other' && (
          <label className="field city__other">
            <span>Your city</span>
            <input
              value={other}
              onChange={(e) => { setOther(e.target.value); setStatus(null); }}
              maxLength={40}
              placeholder="e.g. Sonipat, Toronto"
              autoComplete="address-level2"
            />
          </label>
        )}

        <div className="city__submit">
          <p className="city__selected">
            {target ? <>Selected: <strong>{target}</strong></> : 'No city selected'}
          </p>
          <button type="submit" className="btn btn--primary" disabled={!target || alreadyRequested || sending} aria-busy={sending}>
            {sending ? 'Sending…' : alreadyRequested ? 'Already requested' : 'Request a show'}
          </button>
        </div>

        {status && (
          <p className={`status status--${status.type}`} role="status">{status.text}</p>
        )}
        {status?.type === 'success' && (
          <NextStep
            text={`Want to hear first if ${lastSubmitted.current} gets a date?`}
            href="#crew"
            label="Join the DNW Crew"
            cta="city_to_crew"
            detail={{ city: lastSubmitted.current }}
          />
        )}
      </form>

      {mine.length > 0 && (
        <p className="note">Requested from this device: {mine.join(', ')}.</p>
      )}
      <p className="disclaimer">
        Requests are stored anonymously (city only, no name, email or IP address) to measure demand. No tour dates are implied.
      </p>
    </section>
  );
}
