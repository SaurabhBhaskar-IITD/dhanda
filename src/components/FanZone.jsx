import { useEffect, useRef, useState } from 'react';
import { TRACKS, CITIES, ARTIST } from '../data.js';
import { track } from '../lib/analytics.js';
import { buildShareUrl, buildShareText, copyText } from '../lib/share.js';
import NextStep from './NextStep.jsx';

const VOTES_KEY = 'dnw_votes_v1';
const MY_VOTE_KEY = 'dnw_my_vote_v1';
const CARD_KEY = 'dnw_last_card_v1';

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};

function SongPoll() {
  const [votes, setVotes] = useState(() => read(VOTES_KEY, {}));
  const [mine, setMine] = useState(() => {
    try { return localStorage.getItem(MY_VOTE_KEY); } catch { return null; }
  });
  const total = Object.values(votes).reduce((a, b) => a + b, 0);

  const vote = (id) => {
    // Re-read storage so a fast double click or a second tab cannot add a duplicate vote.
    let stored = null;
    try { stored = localStorage.getItem(MY_VOTE_KEY); } catch { /* storage unavailable */ }
    if (mine || stored) { if (stored && !mine) setMine(stored); return; }
    const next = { ...votes, [id]: (votes[id] || 0) + 1 };
    try {
      localStorage.setItem(VOTES_KEY, JSON.stringify(next));
      localStorage.setItem(MY_VOTE_KEY, id);
    } catch { /* storage unavailable */ }
    setVotes(next);
    setMine(id);
    track('poll_vote', { track_id: id });
  };

  return (
    <div className="poll" id="vote">
      <h3 className="sub-head">Vote for your favourite track</h3>
      <ul className="poll__list">
        {TRACKS.map((t) => {
          const count = votes[t.id] || 0;
          const pct = total ? Math.round((count / total) * 100) : 0;
          const chosen = mine === t.id;
          return (
            <li key={t.id} className={`poll__row ${chosen ? 'is-chosen' : ''}`}>
              <button type="button" className="poll__btn" onClick={() => vote(t.id)} disabled={!!mine} aria-pressed={chosen}>
                <span>{t.title}</span>
                {!mine && <span className="poll__cta">Vote</span>}
                {chosen && <span className="poll__cta">Your vote</span>}
              </button>
              <div className="poll__bar" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
              </div>
              <span className="poll__pct">{pct}%</span>
            </li>
          );
        })}
      </ul>
      <p className="disclaimer">
        {mine
          ? `Vote logged. ${total} vote${total === 1 ? '' : 's'} recorded on this device. Results are local to this browser, not a public poll.`
          : 'One vote per device. Results shown are local to this browser, not a public poll.'}
      </p>
      {mine && (
        <NextStep
          text={`Rep ${TRACKS.find((t) => t.id === mine)?.title || 'your track'} on your own fan card.`}
          href="#fan-card"
          label="Create your fan card"
          cta="vote_to_card"
          detail={{ trackId: mine }}
        />
      )}
    </div>
  );
}

async function drawCard({ nickname, city, trackTitle, url }) {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  try {
    await document.fonts.load('120px Anton');
    await document.fonts.load('40px "Barlow Condensed"');
  } catch { /* fall back to system fonts */ }

  g.fillStyle = '#0A0A0A';
  g.fillRect(0, 0, W, H);

  const glow = g.createLinearGradient(0, 0, W, H);
  glow.addColorStop(0, 'rgba(193,18,31,0.65)');
  glow.addColorStop(0.55, 'rgba(10,10,10,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  g.fillStyle = '#C1121F';
  g.fillRect(0, 0, W, 16);
  g.strokeStyle = '#EDE6D6';
  g.lineWidth = 3;
  g.strokeRect(48, 48, W - 96, H - 96);

  const ink = '#EDE6D6';
  g.fillStyle = '#C1121F';
  g.font = '44px "Barlow Condensed", Impact, sans-serif';
  g.fillText('FAN CARD · DNW CREW PROTOTYPE', 96, 150);

  g.fillStyle = ink;
  g.font = '190px Anton, Impact, sans-serif';
  g.fillText('DHANDA', 92, 380);
  g.fillText('NYOLIWALA', 92, 560);

  g.fillStyle = '#C1121F';
  g.fillRect(96, 610, 260, 10);

  let size = 150;
  g.font = `${size}px Anton, Impact, sans-serif`;
  while (g.measureText(nickname.toUpperCase()).width > W - 200 && size > 60) {
    size -= 6;
    g.font = `${size}px Anton, Impact, sans-serif`;
  }
  g.fillStyle = ink;
  g.fillText(nickname.toUpperCase(), 96, 820);

  const label = (text, y) => {
    g.fillStyle = '#C1121F';
    g.font = '36px "Barlow Condensed", Impact, sans-serif';
    g.fillText(text, 96, y);
  };
  const value = (text, y) => {
    g.fillStyle = ink;
    g.font = '64px "Barlow Condensed", Impact, sans-serif';
    g.fillText(text, 96, y);
  };
  label('CITY', 940);
  value(city.toUpperCase(), 1000);
  label('FAVOURITE TRACK', 1080);
  value(trackTitle.toUpperCase(), 1140);

  g.fillStyle = 'rgba(237,230,214,0.6)';
  g.font = '34px "Barlow Condensed", Impact, sans-serif';
  g.fillText(new URL(url).host, 96, 1236);
  g.fillText('Independent fan concept. Not an official product.', 96, 1278);

  return c.toDataURL('image/png');
}

function FanCard() {
  const saved = read(CARD_KEY, null);
  const [nickname, setNickname] = useState(saved?.nickname || '');
  const [city, setCity] = useState(saved?.city || '');
  const [trackId, setTrackId] = useState(saved?.trackId || TRACKS[0].id);
  const [dataUrl, setDataUrl] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [manualLink, setManualLink] = useState('');
  const [busy, setBusy] = useState(false);
  const shareRef = useRef(null);
  const busyRef = useRef(false);

  // Prefill favourite track from the vote CTA.
  useEffect(() => {
    const onPrefill = (e) => {
      const id = e.detail?.trackId;
      if (id && TRACKS.some((t) => t.id === id)) setTrackId(id);
    };
    window.addEventListener('dnw:prefill', onPrefill);
    return () => window.removeEventListener('dnw:prefill', onPrefill);
  }, []);

  const trackTitle = TRACKS.find((t) => t.id === trackId)?.title || TRACKS[0].title;
  const validNick = /^[\p{L}\p{N} ._-]{2,20}$/u;

  const generate = async (e) => {
    e.preventDefault();
    setError('');
    setNote('');
    if (!validNick.test(nickname.trim())) {
      setError('Nickname: 2 to 20 letters, numbers, spaces, dots, dashes or underscores.');
      return;
    }
    if (!city) {
      setError('Choose your city.');
      return;
    }
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const url = buildShareUrl('fan_card', 'fan_card');
      const png = await drawCard({ nickname: nickname.trim(), city, trackTitle, url });
      setDataUrl(png);
      try {
        localStorage.setItem(CARD_KEY, JSON.stringify({ nickname: nickname.trim(), city, trackId }));
      } catch { /* ignore */ }
      track('fan_card_create', { city, track_id: trackId });
      setNote('Your card is ready. Send it to your crew on WhatsApp: every friend who opens your link is counted as your referral.');
      requestAnimationFrame(() => shareRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    } catch {
      setError('Could not create the card on this browser. Try a different browser.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const shareLink = (channel) => buildShareUrl(channel, 'fan_card');

  const onWhatsApp = () => {
    const text = buildShareText(shareLink('whatsapp'), { trackTitle, city, channel: 'whatsapp' });
    track('share_click', { channel: 'whatsapp' });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const onNativeShare = async () => {
    const url = shareLink('web_share');
    // url is passed separately so apps don't show it twice.
    const text = buildShareText(null, { trackTitle, city, channel: 'social' });
    track('share_click', { channel: 'web_share' });
    if (!navigator.share) {
      setNote('Native sharing is not available here. Use WhatsApp or copy the link.');
      return;
    }
    try {
      const payload = { title: ARTIST.name, text, url };
      if (dataUrl && navigator.canShare) {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], 'dnw-fan-card.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) payload.files = [file];
      }
      await navigator.share(payload);
      // The Web Share API resolves only after the user completes a share: the one confirmable share signal.
      track('share_complete', { channel: 'web_share' });
      setNote('Shared. Thanks for spreading the word.');
    } catch (err) {
      if (err?.name !== 'AbortError') setNote('Sharing was cancelled or failed. Try WhatsApp or copy the link.');
    }
  };

  const referralUrl = shareLink('referral');

  const onCopyReferral = async () => {
    track('share_click', { channel: 'referral_link' });
    const ok = await copyText(referralUrl);
    setManualLink(ok ? '' : referralUrl);
    setNote(ok ? 'Referral URL copied.' : 'Clipboard is blocked here. Select the link below and copy it.');
  };

  const onCopy = async () => {
    const text = buildShareText(shareLink('clipboard'), { trackTitle, city, channel: 'social' });
    track('share_click', { channel: 'clipboard' });
    const ok = await copyText(text);
    if (ok) {
      setManualLink('');
      setNote('Link copied with your share text.');
    } else {
      setManualLink(text);
      setNote('Clipboard is blocked here. Select the text below and copy it.');
    }
  };

  return (
    <div className="fancard" id="fan-card">
      <form className="fancard__form" onSubmit={generate} noValidate>
        <h3 className="sub-head">Create your fan card</h3>
        <label className="field">
          <span>Nickname</span>
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={20}
            placeholder="e.g. Rohtak Ravi"
            autoComplete="nickname"
          />
        </label>
        <label className="field">
          <span>City</span>
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">Choose a city</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Favourite track</span>
          <select value={trackId} onChange={(e) => setTrackId(e.target.value)}>
            {TRACKS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? 'Creating…' : 'Create fan card'}
        </button>
        {error && <p className="status status--error" role="alert">{error}</p>}
      </form>

      <div className="fancard__out" ref={shareRef}>
        {dataUrl ? (
          <>
            <img className="fancard__img" src={dataUrl} alt={`Fan card for ${nickname}, ${city}, favourite track ${trackTitle}`} />
            <div className="fancard__actions">
              <a
                className="btn btn--ghost"
                href={dataUrl}
                download="dnw-fan-card.png"
                onClick={() => { track('fan_card_download'); setNote('Fan card downloaded. Post it on your story and add your referral link.'); }}
              >
                Download PNG
              </a>
              <button type="button" className="btn btn--primary" onClick={onWhatsApp}>Share on WhatsApp</button>
              <button type="button" className="btn btn--ghost" onClick={onNativeShare}>Share</button>
              <button type="button" className="btn btn--ghost" onClick={onCopy}>Copy link</button>
            </div>
            <label className="field fancard__ref">
              <span>Your referral link</span>
              <input readOnly value={referralUrl} onFocus={(e) => e.target.select()} aria-describedby="ref-help" />
            </label>
            <button type="button" className="btn btn--ghost" onClick={onCopyReferral}>Copy referral URL</button>
            <p id="ref-help" className="disclaimer">Tagged with UTM and an anonymous referrer ID so visits from your link can be counted.</p>
            {manualLink && <textarea className="fancard__manual" readOnly value={manualLink} rows={3} onFocus={(e) => e.target.select()} />}
          </>
        ) : (
          <div className="fancard__empty">
            <p>Your card appears here. It is drawn in your browser. Nothing is uploaded.</p>
          </div>
        )}
        {note && <p className="status status--info" role="status">{note}</p>}
      </div>
    </div>
  );
}

export default function FanZone() {
  return (
    <section className="section" id="fan-zone" aria-labelledby="fan-title">
      <header className="section-head">
        <span className="section-num">04</span>
        <h2 id="fan-title">Fan Zone</h2>
        <p>Vote, make your card, and send it to someone who should hear this.</p>
      </header>
      <SongPoll />
      <FanCard />
    </section>
  );
}
