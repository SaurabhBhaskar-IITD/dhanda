import { useEffect, useRef, useState } from 'react';
import { CITIES } from '../data.js';
import { track } from '../lib/analytics.js';
import NextStep from './NextStep.jsx';

const KEY = 'dnw_crew_v1';
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Crew() {
  const [form, setForm] = useState({ name: '', email: '', city: '', consent: false });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(null);
  const lock = useRef(false);

  // Prefill city from a city request CTA, without overwriting a choice.
  useEffect(() => {
    const onPrefill = (e) => {
      const c = e.detail?.city;
      if (c) setForm((f) => (f.city ? f : { ...f, city: c }));
    };
    window.addEventListener('dnw:prefill', onPrefill);
    return () => window.removeEventListener('dnw:prefill', onPrefill);
  }, []);

  const update = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
  };

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter at least 2 characters.';
    if (!EMAIL.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.city) next.city = 'Choose a city.';
    if (!form.consent) next.consent = 'Tick to confirm you understand this is a prototype.';
    setErrors(next);
    if (Object.keys(next).length || lock.current) return;
    lock.current = true;
    setTimeout(() => { lock.current = false; }, 800);

    const list = load();
    const email = form.email.trim().toLowerCase();
    if (list.some((m) => m.email === email)) {
      setErrors({ email: 'This email is already registered on this device.' });
      return;
    }
    list.push({ name: form.name.trim(), email, city: form.city, ts: new Date().toISOString() });
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
    track('fan_signup', { city: form.city });
    setDone({ name: form.name.trim() });
    setForm({ name: '', email: '', city: '', consent: false });
  };

  return (
    <section className="section section--tint" id="crew" aria-labelledby="crew-title">
      <header className="section-head">
        <span className="section-num">05</span>
        <h2 id="crew-title">DNW Crew</h2>
        <p>Fan club prototype for concert alerts and music updates.</p>
      </header>

      <div className="crew">
        <div className="crew__pitch">
          <p>Join for early word on live dates in your city and new releases. Sign-up here is a demo flow only.</p>
          <p className="disclaimer">
            <strong>No real notifications are sent.</strong> Enter demo details only, such as a test email. Do not enter
            a real phone number, address or personal data. Entries are stored in this browser.
          </p>
        </div>

        {done ? (
          <div className="status status--success crew__done" role="status">
            <p>Welcome to the DNW Crew demo list, {done.name}. Nothing was sent to your inbox.</p>
            <button type="button" className="btn btn--ghost" onClick={() => setDone(null)}>Register another</button>
            <NextStep text="While you wait for dates:" href="#fan-card" label="Make your fan card and bring your crew" cta="crew_to_card" />
          </div>
        ) : (
          <form className="crew__form" onSubmit={submit} noValidate>
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={update('name')} autoComplete="given-name" maxLength={40} />
              {errors.name && <small className="field__error">{errors.name}</small>}
            </label>
            <label className="field">
              <span>Email (demo)</span>
              <input type="email" value={form.email} onChange={update('email')} placeholder="demo@example.com" autoComplete="email" />
              {errors.email && <small className="field__error">{errors.email}</small>}
            </label>
            <label className="field">
              <span>City</span>
              <select value={form.city} onChange={update('city')}>
                <option value="">Choose a city</option>
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.city && <small className="field__error">{errors.city}</small>}
            </label>
            <label className="check">
              <input type="checkbox" checked={form.consent} onChange={update('consent')} />
              <span>I understand this is a prototype and no real alerts are sent.</span>
            </label>
            {errors.consent && <small className="field__error">{errors.consent}</small>}
            <button type="submit" className="btn btn--primary">Join the demo list</button>
          </form>
        )}
      </div>
    </section>
  );
}
