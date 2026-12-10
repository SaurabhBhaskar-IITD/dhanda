import { useEffect, useState } from 'react';
import { getConsent, setConsent, hasProductionAnalytics } from '../lib/analytics.js';

export const openConsent = () => window.dispatchEvent(new CustomEvent('dnw:open-consent'));

export default function ConsentBanner() {
  const [open, setOpen] = useState(() => getConsent() === null);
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
    <aside className="consent" role="dialog" aria-live="polite" aria-labelledby="consent-title">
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
    </aside>
  );
}
