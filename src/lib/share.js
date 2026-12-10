import { ARTIST } from '../data.js';
import { getVisitorId } from './analytics.js';

const ENV_SITE = import.meta.env.VITE_SITE_URL || '';
// Ignore the placeholder domain so links always work on the real deployment.
const SITE = (ENV_SITE && !ENV_SITE.includes('your-domain') ? ENV_SITE : window.location.origin).replace(/\/$/, '');

// Builds a referral link with UTM parameters and an anonymous referrer ID so shares are attributable.
export function buildShareUrl(channel, campaign = 'site_share') {
  const url = new URL(SITE + '/');
  url.searchParams.set('utm_source', channel);
  url.searchParams.set('utm_medium', 'social_share');
  url.searchParams.set('utm_campaign', campaign);
  const ref = getVisitorId().slice(0, 8);
  if (ref) url.searchParams.set('ref', ref);
  return url.toString();
}

// Channel-specific share copy. No names or personal details are included.
export function buildShareText(url, { trackTitle, city, channel = 'social' } = {}) {
  const fav = trackTitle ? `"${trackTitle}"` : 'Full Set';
  const from = city && city !== 'Other' ? ` from ${city}` : '';
  const link = url ? `\n${url}` : '';
  if (channel === 'whatsapp') {
    return `🔥 Made my DNW fan card${from}. My favourite ${ARTIST.name} track is ${fav}.\nMake yours, vote for your favourite and request a show in your city 👇${link}`;
  }
  return `My favourite ${ARTIST.name} track: ${fav} 🔥 Repping the DNW Crew${from}. Make your fan card 👇${link}\n#DhandaNyoliwala #HaryanviRap`;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
