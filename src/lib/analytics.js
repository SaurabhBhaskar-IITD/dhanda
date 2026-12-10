// Lightweight, local-first analytics. Events live in localStorage. GA4 is optional.
// Every event carries: anonymous visitor ID, session ID, timestamp and acquisition source.
const EVENTS_KEY = 'dnw_events_v1';
const SESSION_KEY = 'dnw_session_id';
const VISITOR_KEY = 'dnw_visitor_id';
const SOURCE_KEY = 'dnw_session_source';
const UTM_KEY = 'dnw_utm_first_touch';
const CONSENT_KEY = 'dnw_consent_v1';
const REFERRED_KEY = 'dnw_referred_logged';
export const MAX_EVENTS = 2000;

export const EVENT_NAMES = [
  'page_view', 'music_click', 'ticket_click', 'mood_select', 'city_request',
  'poll_vote', 'fan_card_create', 'fan_card_download', 'share_click', 'share_complete',
  'referred_visit', 'fan_signup', 'social_click', 'cta_click', 'calendar_add', 'follow_click',
];
// share_click = share ATTEMPT (button pressed; delivery cannot be confirmed).
// share_complete = Web Share API resolved (user finished the native share sheet).
// fan_card_download = PNG saved; NOT counted as a share.

// Meaningful actions used for engagement and the North Star (Weekly Active Engaged Fans).
// page_view and mood_select (browsing only) are excluded on purpose.
export const ENGAGED_EVENTS = [
  'music_click', 'ticket_click', 'poll_vote', 'city_request',
  'fan_card_create', 'fan_card_download', 'share_click', 'share_complete', 'fan_signup', 'social_click',
  'calendar_add', 'follow_click',
];
// Conversion = the outcomes the site exists for: listening, tickets, crew registration.
export const CONVERSION_EVENTS = ['music_click', 'ticket_click', 'fan_signup', 'calendar_add', 'follow_click'];

const safe = (fn, fallback) => {
  try { return fn(); } catch { return fallback; }
};

const newId = () =>
  (window.crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36))
    .replace(/-/g, '')
    .slice(0, 16);

// Anonymous, random, per-browser ID. Contains no personal data.
export function getVisitorId() {
  return safe(() => {
    if (getConsent() === 'denied') return '';
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = newId();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  }, 'no-visitor');
}

export function getSessionId() {
  return safe(() => {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = newId();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  }, 'no-session');
}

// Capture UTM parameters on arrival. First touch is kept so later visits don't overwrite attribution.
export function captureUtm() {
  return safe(() => {
    const params = new URLSearchParams(window.location.search);
    const utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref'].forEach((k) => {
      if (params.get(k)) utm[k] = params.get(k).slice(0, 80);
    });
    if (Object.keys(utm).length && !localStorage.getItem(UTM_KEY)) {
      localStorage.setItem(UTM_KEY, JSON.stringify({ ...utm, landing: new Date().toISOString() }));
    }
    return utm;
  }, {});
}

export function getFirstTouchUtm() {
  return safe(() => JSON.parse(localStorage.getItem(UTM_KEY) || 'null'), null);
}

// Acquisition source for this session: utm_source, else external referrer host, else "direct".
export function getSessionSource() {
  return safe(() => {
    const params = new URLSearchParams(window.location.search);
    // A new campaign link starts new attribution, like GA4 does.
    let src = params.get('utm_source') ? null : sessionStorage.getItem(SOURCE_KEY);
    if (src) return src;
    let ref = '';
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : '';
      if (host && host !== window.location.hostname) ref = host.replace(/^www\./, '');
    } catch { /* malformed referrer */ }
    src = (params.get('utm_source') || ref || 'direct').slice(0, 60).toLowerCase();
    sessionStorage.setItem(SOURCE_KEY, src);
    return src;
  }, 'unknown');
}

// Consent: null (not chosen) = on-device logging only, no GA4.
// 'granted' = on-device + GA4 (if VITE_GA4_ID). 'denied' = nothing recorded at all.
export function getConsent() {
  return safe(() => localStorage.getItem(CONSENT_KEY), null);
}

export function setConsent(value) {
  safe(() => localStorage.setItem(CONSENT_KEY, value));
  if (value === 'granted') {
    const fresh = !window.__dnwGa4Loaded;
    loadGa4(import.meta.env.VITE_GA4_ID);
    // Send this page's view once, since it was recorded before GA4 was allowed.
    if (fresh && window.gtag) window.gtag('event', 'page_view');
  } else if (value === 'denied') {
    clearEvents();
    safe(() => localStorage.removeItem(VISITOR_KEY));
    safe(() => localStorage.removeItem(UTM_KEY));
    if (window.__dnwGa4Loaded) window[`ga-disable-${import.meta.env.VITE_GA4_ID}`] = true;
  }
  window.dispatchEvent(new CustomEvent('dnw:consent', { detail: value }));
}

export function readEvents() {
  return safe(() => JSON.parse(localStorage.getItem(EVENTS_KEY) || '[]'), []);
}

export function clearEvents() {
  safe(() => localStorage.removeItem(EVENTS_KEY));
}

function loadGa4(id) {
  if (!id || window.__dnwGa4Loaded) return;
  window.__dnwGa4Loaded = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);
  // GTM container (VITE_GTM_ID) for tags managed in Tag Manager. It currently holds no GA4 tag, so GA4
  // is sent only by the gtag config below. Do not add a GA4 page_view tag in GTM, or page views double.
  const gtm = import.meta.env.VITE_GTM_ID;
  if (gtm) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const g = document.createElement("script");
    g.async = true;
    g.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`;
    document.head.appendChild(g);
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  // Manual page_view only (no duplicates); no Google signals or ad personalisation.
  window.gtag('config', id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
}

export const hasProductionAnalytics = () => Boolean(import.meta.env.VITE_GA4_ID);

export function initAnalytics() {
  if (getConsent() === 'denied') return;
  if (getConsent() === 'granted') loadGa4(import.meta.env.VITE_GA4_ID);
  captureUtm();
  getSessionSource();
}

// Logs one referred_visit per session when someone lands from a shared link.
// Self-clicks on your own referral link are ignored.
export function trackReferredVisit() {
  safe(() => {
    const p = new URLSearchParams(window.location.search);
    const ref = (p.get('ref') || '').slice(0, 12);
    if (!ref && p.get('utm_medium') !== 'social_share') return;
    if (sessionStorage.getItem(REFERRED_KEY)) return;
    if (ref && getVisitorId().startsWith(ref)) return;
    sessionStorage.setItem(REFERRED_KEY, '1');
    track('referred_visit', { ref: ref || null, channel: p.get('utm_source') || null, campaign: p.get('utm_campaign') || null });
  });
}

// Reusable tracker: track('music_click', { track_id: 'maruti' })
export function track(name, props = {}) {
  if (getConsent() === 'denied') return null;
  const entry = {
    name,
    ts: Date.now(),
    visitor: getVisitorId(),
    session: getSessionId(),
    source: getSessionSource(),
    first_source: getFirstTouchUtm()?.utm_source || null,
    path: safe(() => window.location.pathname, '/'),
    ...props,
  };
  safe(() => {
    const list = readEvents();
    list.push(entry);
    while (list.length > MAX_EVENTS) list.shift();
    localStorage.setItem(EVENTS_KEY, JSON.stringify(list));
  });
  if (window.gtag && import.meta.env.VITE_GA4_ID && getConsent() === 'granted') {
    window.gtag('event', name, { ...props, acquisition_source: entry.source });
  }
  window.dispatchEvent(new CustomEvent('dnw:track', { detail: entry }));
  return entry;
}
