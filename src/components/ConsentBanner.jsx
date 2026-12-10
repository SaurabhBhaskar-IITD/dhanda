import { useEffect, useState } from 'react';

// Show the banner once fonts are ready and the page is idle, so it never shifts while fonts swap (CLS).
const whenSettled = (fn) => {
  const ready = document.fonts?.ready || Promise.resolve();
  ready.then(() => (window.requestIdleCallback || setTimeout)(fn, { timeout: 1500 }));
};
import { getConsent, setConsent, hasProductionAnalytics } from '../lib/analytics.js';

export const openConsent = () => window.dispatchEvent(new CustomEvent('dnw:open-consent'));

export default function ConsentBanner() {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (getConsent() === null) whenSettled(() => setOpen(true)); }, []);
  const [current, setCurrent] = useState(getConsent);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('dnw:open-consent', onOpen);
    return () => window.removeEventListener('dnw:open-consent', onOpen);
  }, []);

  if (!open) return null;

  const choose = (v) => {
    setConsent(v);
    setCurrent(v);
    setOpen(false);
  };

  return (
    <div className="consent" role="dialog" aria-modal="false" aria-labelledby="consent-title">
      <p id="consent-title" className="consent__title">Analytics &amp; privacy</p>
      <p className="consent__text">
        We count anonymous interactions (clicks, votes, shares; random IDs, never names or emails) to improve this fan
        site.{' '}
        {hasProductionAnalytics()
          ? 'If you allow, they are also sent to Google Analytics (no ad personalisation). '
          : 'They stay in this browser. '}
        Decline and nothing is recorded.
        {current && <> Current choice: <strong>{current === 'granted' ? 'allowed' : 'declined'}</strong>.</>}
      </p>
      <div className="consent__actions">
        <button type="button" className="btn btn--primary" onClick={() => choose('granted')}>Allow analytics</button>
        <button type="button" className="btn btn--ghost" onClick={() => choose('denied')}>Decline</button>
      </div>
    </div>
  );
}
