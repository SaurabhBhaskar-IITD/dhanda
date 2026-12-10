import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { initAnalytics, track, trackReferredVisit } from './lib/analytics.js';

// Legacy dashboard URL (/?analytics=true) now lives at /analytics.
if (new URLSearchParams(window.location.search).get('analytics') === 'true') {
  // Full navigation so the server-side password check always runs.
  window.location.replace('/analytics');
}
const isDashboard = window.location.pathname.replace(/\/+$/, '') === '/analytics';

initAnalytics();
if (!isDashboard) {
  // Referrer origin only: full referrer URLs can carry personal data in query strings.
  let referrer = null;
  try { referrer = document.referrer ? new URL(document.referrer).origin : null; } catch { /* ignore */ }
  track('page_view', { referrer });
  trackReferredVisit();
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
