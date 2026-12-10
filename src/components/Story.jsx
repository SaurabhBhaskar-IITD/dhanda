import { ARTIST, SOCIAL } from '../data.js';
import { track } from '../lib/analytics.js';

export default function Story() {
  return (
    <section className="section" id="story" aria-labelledby="story-title">
      <header className="section-head">
        <span className="section-num">06</span>
        <h2 id="story-title">Artist Story</h2>
      </header>
      <div className="story">
        <p className="story__lead">
          {ARTIST.name} is a Haryanvi rapper and live performer. The work is built on the language, rhythm and street
          life of Haryana, and it is made to be played loud in a room full of people.
        </p>
        <p className="story__body">
          Explore the catalogue on Spotify and YouTube, follow the latest clips on Instagram, and check the live listings
          for upcoming shows.
        </p>
        <ul className="social">
          {SOCIAL.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track(s.label === 'Concert listings' ? 'ticket_click' : 'social_click', { platform: s.label.toLowerCase(), placement: 'story' })}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
