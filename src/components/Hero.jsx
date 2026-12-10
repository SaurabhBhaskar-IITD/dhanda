import { useState } from 'react';
import { ARTIST } from '../data.js';

export default function Hero() {
  const [imgOk, setImgOk] = useState(true);
  // Returning fans who made a card get a personal welcome (read locally, never sent anywhere).
  const [fan] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dnw_last_card_v1'))?.nickname || ''; } catch { return ''; }
  });

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero__media">
        {imgOk ? (
          <img
            src={ARTIST.heroImage}
            alt="Dhanda Nyoliwala"
            fetchPriority="high"
            onError={() => setImgOk(false)}
          />
        ) : (
          <div className="hero__fallback" aria-hidden="true">
            <span>DNW</span>
          </div>
        )}
        <div className="hero__shade" aria-hidden="true" />
      </div>

      <div className="hero__content">
        {fan && <p className="welcome">Welcome back, {fan}</p>}
        <p className="eyebrow">Haryanvi rap · Live performer</p>
        <h1 id="hero-title" className="hero__title">
          <span>Dhanda</span>
          <span className="hero__title-accent">Nyoliwala</span>
        </h1>
        <p className="hero__tag">{ARTIST.tagline}</p>
        <div className="hero__ctas">
          <a className="btn btn--primary" href="#music">Explore Music</a>
          <a className="btn btn--ghost" href="#shows">Experience Live</a>
        </div>
        <p className="hero__credit">
          Reference photograph: {ARTIST.heroImageSource}. Replace with licensed imagery before launch.
        </p>
      </div>
    </section>
  );
}
