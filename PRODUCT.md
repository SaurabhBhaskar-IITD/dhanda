# PRODUCT.md: Dhanda Nyoliwala growth platform (MVP)

Independent PM interview concept. Not affiliated with or endorsed by the artist, any label, venue or ticketing platform. No artist facts, shows or statistics are invented: all content comes from the brief. Growth tactics, loops, launch plan and A/B tests are in [GROWTH.md](GROWTH.md).

## Vision and problem

**Vision:** the one link a Haryanvi rap fan sends to a friend: hear the music, show their fandom, catch the next show.

**Problem:** the artist's audience is spread across Instagram, YouTube, Spotify and ticketing sites. Nobody owns the relationship: there is no fan identity, no record of where demand is, no way to reach fans when a new release or show drops, and no measure of which channel brings engaged fans.

## Audit summary (four lenses)

| Lens | Found | Fixed in this pass |
| --- | --- | --- |
| First-time visitor | Track list ended in a dead end; no reason to come back | Follow on Spotify / Subscribe on YouTube CTAs; "Vote" next step |
| Hardcore fan | No recognition on return; "Other" city was useless for diaspora fans | "Welcome back, {nickname}"; type-your-own city; picks based on your vote |
| Concert attendee | Only "Get tickets"; no reminder or way to rally friends; past shows would linger | Add-to-calendar (.ics with 2-day reminder), "Tell your crew" WhatsApp share per show, past dates hidden automatically, empty state |
| Management team | No retention or activation view; event schema thin for Google | Activation and return rate KPIs; `MusicEvent` JSON-LD with address, performer, status |
| Technical | No security headers or long caching for assets; consent dialog fine; Crew success was a dead end | `vercel.json` security + cache headers; Crew → fan card CTA; image host preconnect; mobile nav fade hints at scrollable links |

## Personas (detail in GROWTH.md)

Reel Discoverer · Haryana Loyalist · Show Hunter · Diaspora Fan · Management team (internal).

## Features: problem, why prioritised, success metric

Status key: ✅ works for real · 🧪 browser-local prototype · 🔮 proposed.

| Feature | Status | User problem | Why prioritised | Measured by |
| --- | --- | --- | --- | --- |
| Full Set embed + track links | ✅ | "Where do I hear it?" | Core value; first action | `music_click` / visitors |
| Mood discovery + "Because you voted X" picks | ✅ (editorial tags) | Too many tracks, no starting point | Low effort personalisation | `mood_select` → `music_click` |
| Follow on Spotify / Subscribe on YouTube | ✅ | Missing new releases | Only no-backend retention channel for drops | `follow_click` / visitors |
| Live shows + tickets | ✅ (dates from brief) | "Is he near me, where are tickets?" | Direct revenue | `ticket_click` / visitors |
| Add to calendar (.ics) | ✅ | Forget the date before buying | High intent, zero backend | `calendar_add`; tickets after calendar |
| Show share to WhatsApp | ✅ | People go to gigs in groups | Group demand drives tickets | `share_click[context=show]`, `referred_visit[campaign=show_*]` |
| City requests (incl. typed city) | ✅ server-side (Netlify Functions + Blobs) | "Come to my city" | Demand signal for routing | distinct visitors per city |
| Song vote | 🧪 | Fans want a voice | Zero-friction first action | `poll_vote` / visitors |
| Fan card + referral link | ✅ (generation, sharing) | Fans want to show identity | Compounding acquisition loop | share attempts / card, referred visits / share |
| DNW Crew registration | 🧪 demo, nothing sent | "Tell me first" | Future owned channel | `fan_signup` / visitors |
| Contextual next-step CTAs | ✅ | Dead ends after actions | Raises actions per visitor | `cta_click` by `cta` |
| Welcome back | 🧪 (reads local card) | Return visits feel anonymous | Emotional connection, near-zero effort | return rate |
| Analytics tracker + `/analytics` | 🧪 local; ✅ GA4 when configured and consented | Team can't see what works | Everything else depends on it | data completeness |
| Consent + privacy note | ✅ | Trust; legal hygiene | Required before GA4 | consent rate (GA4) |
| SEO / OG / JSON-LD | ✅ | Not findable; bad link previews | Free acquisition | impressions, CTR (Search Console) |

## User journeys

1. **Reel Discoverer:** lands from Instagram (UTM) → Full Set → mood filter → "Vote" CTA → vote → "Make your card" (track prefilled) → WhatsApp share → friend lands as `referred_visit`.
2. **Show Hunter:** "Experience Live" → Get tickets or Add to calendar → Tell your crew → or "Request your city" → Crew (city prefilled).
3. **Loyalist (return):** "Welcome back" → picks from their vote → follow on Spotify → new card / share.

## North Star and KPIs

**Weekly Active Engaged Fans (WAEF):** unique visitors with ≥1 meaningful action in a Mon–Sun week.
Validation: it rises only with behaviour that predicts streams, tickets or referrals; it is weekly to match release and show cycles; it can't be inflated by page views or filter taps (`page_view`, `mood_select`, `cta_click`, `referred_visit` are excluded).

Supporting KPIs (formulas in GROWTH.md): activation rate, engagement rate, conversion rate (listen, ticket, calendar, follow, crew), return rate, share attempt rate, referral yield, ticket CTR, city demand.

**Tracked vs inferred:** everything in `/analytics` is counted from recorded events. Share delivery, ticket purchases and streams are **not** observable: `share_click` and `ticket_click` are intent, not outcomes. Only `share_complete` (native share sheet) confirms a share.

## Event dictionary (16)

`page_view`, `music_click`, `mood_select`, `follow_click`, `ticket_click`, `calendar_add`, `city_request`, `poll_vote`, `fan_card_create`, `fan_card_download`, `share_click`, `share_complete`, `referred_visit`, `fan_signup`, `social_click`, `cta_click`.
Every event carries anonymous `visitor`, `session`, `ts`, `source`, `first_source`, `path`. GA4 receives the event name and its props (no IDs, names or emails) only after consent.

## Prioritisation (impact vs effort)

- **P0 (done):** analytics foundation, share loop, duplicate protection, consent, SEO previews.
- **P1 (done):** contextual CTAs, calendar + show share, follow CTAs, typed city, welcome back, picks, activation/return KPIs, security headers.
- **P2 (proposed):** CTA impression events for true CTR; A/B variant assignment; show-specific OG images; Hindi/Haryanvi copy toggle; PWA install.
- **P3 (needs backend):** real Crew messaging, global poll and city tallies, referral leaderboard, server-side events.

## MVP limitations

- City requests are stored server-side (Netlify Blobs, one record per submission, city + source + timestamp only) and shown globally in /analytics → Concert Demand Intelligence. Votes, fan cards and Crew sign-ups still live **only in the visitor's browser**. `/analytics` shows one browser (normally 1 visitor). Cross-visitor data needs GA4 (`VITE_GA4_ID` + consent) or a backend.
- DNW Crew is a demo: nothing is sent or stored server-side.
- Referral credit for the sharer needs cross-device joins (GA4 custom dimension or backend).
- Track links open search results until exact URLs are confirmed; hero photo is a reference asset to replace before launch.
- Mood tags and picks are editorial, not listening data.
- No CSP header yet (would need allow-lists for GA4, YouTube and Google Fonts).

## Roadmap

1. Week 1–2: GA4 property, custom dimensions, Search Console, licensed imagery, exact track URLs.
2. Month 1: serverless endpoint (Vercel function + hosted DB) for Crew, city tallies, global poll.
3. Month 2: WhatsApp/email alerts by city for new shows and releases; referral leaderboard.
4. Month 3: personalised recommendations from real listening data (Spotify API), localisation.

## Deploy (Vercel)

Vite preset · build `npm run build` · output `dist`. Set `VITE_SITE_URL` and optionally `VITE_GA4_ID`. `vercel.json` handles the `/analytics` rewrite, noindex, security headers and immutable asset caching.
