# Dhanda Nyoliwala: fan website prototype

An independent interview concept project. It is not an official website and is not affiliated with or endorsed by the artist, any label, venue or ticketing platform.

Product focus: user acquisition and engagement. Built with React + Vite and plain CSS. No backend, auth or paid APIs.

## Setup

```bash
npm install
npm run dev        # local dev server
npm run build      # production build to dist/
npm run preview    # preview the build
```

Optional environment variables (copy `.env.example` to `.env.local`):

- `VITE_GA4_ID`: GA4 measurement ID (production: `G-JD3Z2ZRZBT`, set in `.env.production`).
- `VITE_GTM_ID`: Google Tag Manager container (production: `GTM-NGHFZNGD`). Both load only after the visitor allows analytics. Do not add a GA4 page_view tag inside GTM, or page views will double.
- `VITE_SITE_URL`: canonical URL used for share and UTM links.

The build replaces the placeholder `https://your-domain.vercel.app` in `index.html`, `robots.txt` and `sitemap.xml` with `VITE_SITE_URL` (or Vercel's production URL when unset).

## Private analytics

`/analytics` and `/analytics/api/*` use HTTP Basic Auth (any username). The password is set server-side: override the MVP default with the `ANALYTICS_PASSWORD` environment variable in Netlify. City requests: `POST /api/city-request` → Netlify Blobs store `concert-requests`; protected export at `/analytics/api/concert-demand?format=csv`.

## Deploy to Netlify

Connected to this GitHub repo: every push to `main` redeploys. `netlify.toml` sets the build (`npm run build` → `dist`), the `/analytics` route, security and cache headers. Netlify's `URL` is used for canonical, OG and share links unless `VITE_SITE_URL` is set.

## Deploy to Vercel

Vercel detects Vite automatically. Use Build command `npm run build` and Output directory `dist`.

```bash
npx vercel --prod
```

## Implemented features

1. **Hero**: artist visual, DHANDA NYOLIWALA typography, tagline, Explore Music and Experience Live CTAs. The image falls back to a typographic panel if it fails to load.
2. **Music**: Full Set embedded on click (privacy-enhanced YouTube embed) with an external fallback. Seven tracks with Spotify and YouTube links. Mood filters: Hype, Chill, Desi.
3. **Live Shows**: three listed events with external ticket CTAs (district.in), plus a link to all listings.
4. **Bring DNW to Your City**: interactive city selection. Requests are stored in localStorage, repeat requests for the same city are blocked, and a confirmation is shown. Labelled prototype data.
5. **Fan Zone**: one-vote-per-device favourite-track poll with immediate bar feedback. Fan card generator (nickname, city, favourite track) drawn on canvas with PNG download. Sharing via WhatsApp, Web Share API (with image where supported) and a clipboard fallback, with UTM-tagged links.
6. **DNW Crew**: validated fan club demo form, localStorage, duplicate-email check, and an explicit disclosure that no real notifications are sent.
7. **Artist Story**: short introduction and social links.
8. **SEO**: title, description, Open Graph, Twitter card, canonical, JSON-LD `MusicGroup` with `MusicEvent` entries, `robots.txt`, `sitemap.xml`.
9. **Analytics**: local-first event tracker (`src/lib/analytics.js`) for `page_view`, `music_click`, `ticket_click`, `mood_select`, `city_request`, `poll_vote`, `fan_card_create`, `share_click`, `fan_signup`. First-touch UTM capture. Optional GA4. Anonymous visitor ID, session ID, timestamp and acquisition source on every event. Plus calendar, show sharing, follow CTAs and contextual next steps (see PRODUCT.md). Dashboard at `/analytics` with Weekly Active Engaged Fans (North Star), engagement and conversion rates, sources, songs and cities, from real browser data only. See PRODUCT.md.

## Acquisition strategy

- **Search**: unique page titles and structured data for the artist name, track names and the three festival dates.
- **Share loops**: the fan card carries a UTM-tagged link, so every shared card can be attributed to `fan_card` and channel.
- **Ticket path**: the Live section sits above the fold on a return visit, and each show links straight to its ticket page.
- **Cross-channel**: links to Spotify, YouTube and Instagram from the hero and footer. Attribute incoming traffic with UTM tags on social posts and bios.

## Engagement strategy

- **Low-friction first actions**: a poll vote and a mood filter need no form.
- **Creative reward**: the fan card gives fans something to post, which turns listeners into distribution.
- **Demand signal**: city requests show where fans want shows. This is a prototype, so the results are not used for planning yet.
- **Opt-in crew**: the DNW Crew list is a stated future channel for concert alerts.

## KPIs

- Visit to music click rate (`music_click` / `page_view`)
- Visit to ticket click rate (`ticket_click` / `page_view`)
- Fan card creation rate (`fan_card_create` / `page_view`)
- Share rate (`share_click` / `fan_card_create`)
- Fan signup rate (`fan_signup` / `page_view`)
- City request rate (`city_request` / `page_view`)
- Mood filter use (`mood_select`) and poll participation (`poll_vote`)

## Prototype limitations

- All analytics, votes, city requests and crew sign-ups live in one browser's localStorage. Nothing is aggregated across users. The dashboard is a per-browser view, not production analytics. For real data, connect GA4 or a backend.
- City request and crew data are not sent anywhere. No tour is announced by the city requests.
- No real notifications are sent by the DNW Crew.
- Mood tags are editorial prototype curation, not streaming or audience data.
- Spotify and YouTube track links open search results. Replace them with exact track URLs once confirmed.
- The hero image is a reference asset from premiertickets.co. Replace it with licensed imagery before launch.
- The Full Set video ID (`DW9F2jELRd8`) is taken from the brief. Confirm it is an official upload before public launch.
- Event dates and ticket links come from the brief. Verify them on the ticketing pages.
- Canvas fan cards use the Anton and Barlow Condensed fonts when they load. Otherwise they fall back to Impact or system sans-serif.
