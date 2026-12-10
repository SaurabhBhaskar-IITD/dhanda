import { useState } from 'react';
import { SHOWS, ARTIST } from '../data.js';
import { track } from '../lib/analytics.js';
import { buildShareUrl } from '../lib/share.js';
import NextStep from './NextStep.jsx';

const today = () => new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD

// All-day .ics so fans get a reminder in their own calendar (no backend needed).
function downloadIcs(s) {
  const d = (iso) => iso.replace(/-/g, '');
  const endExcl = new Date(`${s.end}T00:00:00Z`);
  endExcl.setUTCDate(endExcl.getUTCDate() + 1);
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DNW fan site//EN', 'BEGIN:VEVENT',
    `UID:${s.id}@dnw-fan-site`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${d(s.start)}`, `DTEND;VALUE=DATE:${endExcl.toISOString().slice(0, 10).replace(/-/g, '')}`,
    `SUMMARY:${ARTIST.name} at ${s.name}`, `LOCATION:${s.city}\\, India`,
    `DESCRIPTION:Tickets: ${s.url}`, `URL:${s.url}`,
    'BEGIN:VALARM', 'TRIGGER:-P2D', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `dnw-${s.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function shareShow(s) {
  const url = buildShareUrl('whatsapp', `show_${s.id}`);
  const text = `🎤 ${ARTIST.name} live at ${s.name}, ${s.city} · ${s.dates}. Who's coming? 👇
${url}`;
  track('share_click', { channel: 'whatsapp', context: 'show', event_id: s.id });
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export default function Shows() {
  const [added, setAdded] = useState('');
  // Dates come from the listings; shows whose last day has passed are hidden automatically.
  const upcoming = SHOWS.filter((s) => s.end >= today());

  return (
    <section className="section" id="shows" aria-labelledby="shows-title">
      <header className="section-head">
        <span className="section-num">02</span>
        <h2 id="shows-title">Live Shows</h2>
        <p>Upcoming festival dates. Tickets open on the official ticketing page.</p>
      </header>

      <ul className="shows">
        {upcoming.map((s) => (
          <li className="show" key={s.id}>
            <p className="show__dates">{s.dates}</p>
            <div className="show__info">
              <h3>{s.name}</h3>
              <p>{s.city}</p>
            </div>
            <a
              className="btn btn--primary show__cta"
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track('ticket_click', { event_id: s.id, city: s.city })}
            >
              Get tickets
            </a>
            <div className="show__more">
              <button
                type="button"
                className="show__link"
                onClick={() => { downloadIcs(s); setAdded(s.id); track('calendar_add', { event_id: s.id, city: s.city }); }}
              >
                {added === s.id ? 'Added ✓' : 'Add to calendar'}
              </button>
              <button type="button" className="show__link" onClick={() => shareShow(s)}>Tell your crew</button>
            </div>
          </li>
        ))}
      </ul>

      {upcoming.length === 0 && (
        <p className="status status--info">No upcoming dates are listed right now. Check all listings below or request a show in your city.</p>
      )}
      <NextStep text="Not near you?" href="#city" label="Request a show in your city" cta="shows_to_city" />

      <p className="note">
        <a
          href={ARTIST.concerts}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('ticket_click', { event_id: 'all-listings', placement: 'listings' })}
        >
          See all listings
        </a>
        . Dates and ticket links come from the listings supplied for this project. Confirm details on the ticketing page before you travel.
      </p>
    </section>
  );
}
