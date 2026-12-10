import { track } from '../lib/analytics.js';

// Contextual post-action CTA. `detail` prefills the next form (e.g. { trackId } or { city }).
export const prefill = (detail) => window.dispatchEvent(new CustomEvent('dnw:prefill', { detail }));

export default function NextStep({ text, href, label, cta, detail }) {
  return (
    <p className="status status--info next-step" role="status">
      {text}{' '}
      <a
        href={href}
        onClick={() => {
          if (detail) prefill(detail);
          track('cta_click', { cta });
        }}
      >
        {label} →
      </a>
    </p>
  );
}
