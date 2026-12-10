import { useEffect, useState } from 'react';
import { TRACKS, MOODS, FULL_SET_VIDEO_ID, spotifySearch, youtubeSearch, ARTIST } from '../data.js';
import { track } from '../lib/analytics.js';
import NextStep from './NextStep.jsx';

function FullSet() {
  const [playing, setPlaying] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${FULL_SET_VIDEO_ID}`;

  return (
    <div className="fullset">
      <div className="fullset__frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${FULL_SET_VIDEO_ID}?rel=0`}
            title="Full Set by Dhanda Nyoliwala"
            loading="lazy"
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="fullset__poster"
            onClick={() => {
              setPlaying(true);
              track('music_click', { track_id: 'full-set', platform: 'youtube', action: 'embed_play' });
            }}
          >
            <span className="fullset__kicker">Featured</span>
            <span className="fullset__title">Full Set</span>
            <span className="fullset__play">Play video</span>
          </button>
        )}
      </div>
      <p className="fullset__fallback">
        Video not loading?{' '}
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('music_click', { track_id: 'full-set', platform: 'youtube', action: 'external_fallback' })}
        >
          Open Full Set on YouTube
        </a>
      </p>
    </div>
  );
}

// Personal pick: the voted track's mood (editorial tags), read from this browser only.
function readVote() {
  try { return localStorage.getItem('dnw_my_vote_v1'); } catch { return null; }
}

export default function Music() {
  const [mood, setMood] = useState('all');
  const [voted, setVoted] = useState(readVote);
  useEffect(() => {
    const onTrack = (e) => { if (e.detail?.name === 'poll_vote') setVoted(readVote()); };
    window.addEventListener('dnw:track', onTrack);
    return () => window.removeEventListener('dnw:track', onTrack);
  }, []);
  const votedTrack = TRACKS.find((t) => t.id === voted);
  const pickMoodId = votedTrack?.moods[0];
  const [discovered, setDiscovered] = useState(false);
  const list = mood === 'all' ? TRACKS : TRACKS.filter((t) => t.moods.includes(mood));

  const pickMood = (id) => {
    setMood(id);
    if (id !== 'all') setDiscovered(true);
    track('mood_select', { mood: id });
  };

  return (
    <section className="section" id="music" aria-labelledby="music-title">
      <header className="section-head">
        <span className="section-num">01</span>
        <h2 id="music-title">Music</h2>
        <p>Start with the Full Set, then pick a mood.</p>
      </header>

      <FullSet />

      {votedTrack && pickMoodId && mood !== pickMoodId && (
        <p className="note picks">
          Because you voted <strong>{votedTrack.title}</strong>:{' '}
          <button type="button" className="show__link" onClick={() => pickMood(pickMoodId)}>
            more {MOODS.find((m) => m.id === pickMoodId)?.label} tracks
          </button>
        </p>
      )}

      <div className="moods" role="group" aria-label="Filter tracks by mood">
        {MOODS.map((m) => (
          <button
            key={m.id}
            type="button"
            className="chip"
            aria-pressed={mood === m.id}
            onClick={() => pickMood(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <ol className="tracklist" aria-live="polite">
        {list.map((t, i) => (
          <li className="track" key={t.id}>
            <span className="track__num">{String(i + 1).padStart(2, '0')}</span>
            <div className="track__meta">
              <h3>{t.title}</h3>
              <span className="track__moods">{t.moods.join(' · ')}</span>
            </div>
            <div className="track__links">
              <a
                href={spotifySearch(t.title)}
                aria-label={`${t.title} on Spotify`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { setDiscovered(true); track('music_click', { track_id: t.id, platform: 'spotify' }); }}
              >
                Spotify
              </a>
              <a
                href={youtubeSearch(t.title)}
                aria-label={`${t.title} on YouTube`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { setDiscovered(true); track('music_click', { track_id: t.id, platform: 'youtube' }); }}
              >
                YouTube
              </a>
            </div>
          </li>
        ))}
      </ol>

      {discovered && (
        <NextStep text="Found your sound?" href="#vote" label="Vote for your favourite track" cta="music_to_vote" />
      )}

      <p className="note">
        Artist profile: <a href={ARTIST.spotify} target="_blank" rel="noopener noreferrer">Spotify</a>. Track links open
        search results for the artist and title. Mood tags are editorial prototype curation.
      </p>

      <div className="follow" aria-label="Get new releases">
        <a className="btn btn--primary" href={ARTIST.spotify} target="_blank" rel="noopener noreferrer" onClick={() => track('follow_click', { platform: 'spotify' })}>
          Follow on Spotify for new drops
        </a>
        <a className="btn btn--ghost" href={`${ARTIST.youtube}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" onClick={() => track('follow_click', { platform: 'youtube' })}>
          Subscribe on YouTube
        </a>
      </div>
    </section>
  );
}
