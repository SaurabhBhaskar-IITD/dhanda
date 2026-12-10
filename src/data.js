// Single source of truth for artist content. Only facts supplied in the brief are used.
export const ARTIST = {
  name: 'Dhanda Nyoliwala',
  shortName: 'DNW',
  tagline: 'Rooted in Haryana. Heard worldwide.',
  spotify: 'https://open.spotify.com/artist/2rN8LHqK4TBI7y3d9POvJb',
  youtube: 'https://www.youtube.com/@its_dhanda_nyoliwala',
  instagram: 'https://www.instagram.com/dhanda_nyoliwala',
  concerts: 'https://www.district.in/events/dhanda-nyoliwala/artist',
  // Reference photograph supplied in the brief. Attribution shown in the hero.
  heroImage: 'https://wp-admin.premiertickets.co/assets/uploads/2026/02/Dhanda-Nyoliwala.jpg',
  heroImageSource: 'premiertickets.co (reference asset supplied in the project brief)',
};

export const FULL_SET_VIDEO_ID = 'DW9F2jELRd8';

// Mood tags are editorial prototype curation, not audience or streaming data.
export const TRACKS = [
  { id: 'full-set', title: 'Full Set', moods: ['hype'], hasVideo: true },
  { id: 'russian-bandana', title: 'Russian Bandana', moods: ['hype', 'desi'] },
  { id: 'knife-brows', title: 'Knife Brows', moods: ['hype'] },
  { id: 'up-to-u', title: 'Up To U', moods: ['chill'] },
  { id: 'not-guilty', title: 'Not Guilty', moods: ['chill', 'desi'] },
  { id: 'maruti', title: 'Maruti', moods: ['desi'] },
  { id: 'tension', title: 'Tension', moods: ['chill'] },
];

export const MOODS = [
  { id: 'all', label: 'All' },
  { id: 'hype', label: 'Hype' },
  { id: 'chill', label: 'Chill' },
  { id: 'desi', label: 'Desi' },
];

// Search links avoid inventing per-track IDs. Replace with exact track URLs when confirmed.
export const spotifySearch = (title) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${title} ${ARTIST.name}`)}`;
export const youtubeSearch = (title) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ARTIST.name} ${title}`)}`;

export const SHOWS = [
  {
    id: 'rolling-loud-mumbai',
    name: 'Rolling Loud India',
    city: 'Mumbai',
    dates: 'December 12–13, 2026',
    start: '2026-12-12',
    end: '2026-12-13',
    url: 'https://www.district.in/events/rolling-loud-india-2026-buy-tickets',
  },
  {
    id: 'pinnaca-lucknow',
    name: 'Pinnaca Festival',
    city: 'Lucknow',
    dates: 'December 19–20, 2026',
    start: '2026-12-19',
    end: '2026-12-20',
    url: 'https://www.district.in/events/pinnaca-festival-2026-buy-tickets',
  },
  {
    id: 'kangra-dharamshala',
    name: 'Kangra Valley Karnival',
    city: 'Dharamshala',
    dates: 'December 24–25, 2026',
    start: '2026-12-24',
    end: '2026-12-25',
    url: 'https://www.district.in/events/kangra-valley-karnival-2026-buy-tickets',
  },
];

// Cities for demand registration. Not a tour announcement.
export const CITIES = [
  'Delhi NCR', 'Chandigarh', 'Rohtak', 'Hisar', 'Jaipur', 'Lucknow',
  'Mumbai', 'Pune', 'Bengaluru', 'Kolkata', 'Dharamshala', 'Other',
];

export const SOCIAL = [
  { label: 'Spotify', href: ARTIST.spotify },
  { label: 'YouTube', href: ARTIST.youtube },
  { label: 'Instagram', href: ARTIST.instagram },
  { label: 'Concert listings', href: ARTIST.concerts },
];
