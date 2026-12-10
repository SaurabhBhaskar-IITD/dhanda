import { useRef, useState } from 'react';
import { CITIES } from '../data.js';
import { track } from '../lib/analytics.js';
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

  // "Other" lets diaspora and smaller-town fans name their own city.
  const target = selected === 'Other' ? other.trim().replace(/\s+/g, ' ') : selected;
  const validOther = /^[\p{L} .'-]{2,40}$/u.test(target);
  const alreadyRequested = target && requests[target];

  const submit = (e) => {
    e.preventDefault();
    if (!selected) {
      setStatus({ type: 'error', text: 'Pick a city first.' });
      return;
    }
    if (selected === 'Other' && !validOther) {
      setStatus({ type: 'error', text: 'Type your city name (2 to 40 letters).' });
      return;
    }
    const current = loadRequests();
    // Ignore an accidental second click so the success message stays visible.
    if (lastSubmitted.current === target) return;
    if (current[target]) {
      setStatus({ type: 'info', text: `${target} is already on your list from this device.` });
      return;
    }
    current[target] = new Date().toISOString();
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      /* storage unavailable: confirmation still shown for this session */
    }
    setRequests(current);
    lastSubmitted.current = target;
    track('city_request', { city: target, custom: selected === 'Other' });
    setStatus({
      type: 'success',
      text: `Request logged for ${target}. Thank you. This is prototype data and no tour has been announced.`,
    });
  };

  const mine = Object.keys(requests);

  return (
    <section className="section section--tint" id="city" aria-labelledby="city-title">
      <header className="section-head">
        <span className="section-num">03</span>
        <h2 id="city-title">Bring DNW to Your City</h2>
        <p>Tell us where you want a show. Requests are stored on this device only.</p>
      </header>

      <form className="city" onSubmit={submit} noValidate>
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
          <button type="submit" className="btn btn--primary" disabled={!target || alreadyRequested}>
            {alreadyRequested ? 'Already requested' : 'Request a show'}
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
        Prototype data. Requests are not sent to the artist or any promoter, and no tour dates are implied.
      </p>
    </section>
  );
}
