# GROWTH.md: DNW growth plan

Companion to [PRODUCT.md](PRODUCT.md). No engagement numbers are claimed here: every target below is a hypothesis to be measured, not a result.

## Target personas

| Persona | Who | Job to be done | Hook on site |
| --- | --- | --- | --- |
| **Reel Discoverer** | 16–24, heard a DNW clip on Instagram/YouTube Shorts | "Find that song and the rest of the vibe" | Full Set, mood filter → vote CTA |
| **Haryana Loyalist** | Core fan in Rohtak/Hisar/Delhi NCR, WhatsApp-heavy | "Show I'm a real fan, rep my city" | Fan card, vote, city request |
| **Show Hunter** | Festival goer in metro cities | "Is he playing near me, where are tickets" | Live Shows, ticket CTAs |
| **Diaspora Fan** | Haryanvi listeners abroad | "Stay connected, ask for a show" | City request (Other), DNW Crew |

## Acquisition channels

1. **WhatsApp groups and statuses**: fan card share with channel-specific copy and a UTM + `ref` link.
2. **Instagram bio / story links**: `?utm_source=instagram&utm_medium=bio|story&utm_campaign=<drop>`.
3. **YouTube descriptions and pinned comments**: `utm_source=youtube`.
4. **Organic search**: artist, track and event queries (JSON-LD `MusicGroup`/`MusicEvent`, OG image, crawlable fallback).
5. **Event partners**: ticketing pages link back with `utm_source=<partner>` (needs partner agreement).

## Engagement strategy

- **One next step after every action** (contextual CTAs):
  music discovery → vote · vote → fan card (track prefilled) · fan card → WhatsApp/referral share · city request → DNW Crew (city prefilled).
- Zero-form first action (mood filter, vote) above any form.
- Instant feedback on every action; duplicate submissions blocked.
- Identity reward (fan card) is the bridge from engagement to distribution.

## Growth loops (three core + one conversion loop)

1. **Fan card referral loop** (acquisition)
   Visitor votes → creates card → shares on WhatsApp with `ref` link → friend lands (`referred_visit`) → friend votes and creates a card → …
   Measured by: share attempts per card, referred visits per share attempt, fan cards per referred visitor.
2. **City demand loop** (engagement → retention)
   Fan requests a city → joins DNW Crew for that city → team uses demand ranking to plan → announcement sent to that city's crew → fans share the date → more city requests.
   Requires a backend and real messaging (not in MVP; Crew is a demo).
3. **Discovery-to-identity loop** (engagement)
   Reel → mood filter → music click → vote → card → card posted on Instagram story with link → new Reel Discoverers.

4. **Show squad loop** (conversion)
   Show Hunter adds a date to calendar → "Tell your crew" on WhatsApp (`utm_campaign=show_<id>`) → friends land, click tickets → they share with their own group.

## North Star Metric

**Weekly Active Engaged Fans (WAEF)**: unique visitors with ≥1 meaningful action in a Mon–Sun week.
Meaningful: `music_click`, `ticket_click`, `poll_vote`, `city_request`, `fan_card_create`, `fan_card_download`, `share_click`, `share_complete`, `fan_signup`, `social_click`, `calendar_add`, `follow_click`. Excluded: `page_view`, `mood_select`, `cta_click`, `referred_visit`.

## KPI formulas

| KPI | Formula |
| --- | --- |
| WAEF | count distinct visitor where event ∈ meaningful and week = W |
| Engagement rate | engaged visitors ÷ unique visitors |
| Conversion rate | visitors with (`music_click` ∨ `ticket_click` ∨ `calendar_add` ∨ `follow_click` ∨ `fan_signup`) ÷ unique visitors |
| Activation rate | visitors with a meaningful action in their first session ÷ unique visitors |
| Return rate | visitors with ≥2 sessions ÷ unique visitors |
| Show squad rate | `share_click[context=show]` ÷ `ticket_click` |
| Ticket CTR | visitors with `ticket_click` ÷ unique visitors |
| Card creation rate | visitors with `fan_card_create` ÷ unique visitors |
| Share attempt rate | `share_click` ÷ `fan_card_create` |
| Download rate (not a share) | `fan_card_download` ÷ `fan_card_create` |
| Native share completion | `share_complete` ÷ `share_click[channel=web_share]` |
| Referral yield (K-proxy) | `referred_visit` ÷ `share_click` |
| CTA click-through | `cta_click[cta=X]` ÷ sessions that saw CTA X (needs an impression event; today use raw clicks) |
| Crew registration rate | `fan_signup` ÷ unique visitors |
| City demand | distinct visitors per `city_request.city` |

Cross-visitor values come from GA4 (custom events + the same names) once `VITE_GA4_ID` is set and fans consent. `/analytics` shows one browser only.

## 30-day launch plan

| Days | Focus | Actions | Exit check |
| --- | --- | --- | --- |
| 1–3 | Instrument | Set `VITE_SITE_URL`, `VITE_GA4_ID`; register custom dimensions (`channel`, `track_id`, `city`, `cta`, `acquisition_source`) in GA4; verify events in DebugView; replace hero image with licensed art; confirm track URLs | All 16 events visible in GA4 DebugView |
| 4–7 | Seed | UTM links in Instagram/YouTube bios, pinned comments, 3 fan WhatsApp groups; share one "make your fan card" story | First referred visits recorded |
| 8–14 | Show push | Promote Mumbai, Lucknow, Dharamshala dates with city-specific UTMs; run A/B test 1 | Ticket CTR baseline per source |
| 15–21 | Loop tuning | Run A/B test 2 (share copy); review share attempt → referred visit rate by channel | Pick winning copy |
| 22–30 | Retention | Publish top-requested cities (real data only); run A/B test 3; decide on backend for Crew alerts | WAEF trend week-over-week; go/no-go on backend |

## A/B testing hypotheses

1. **Vote → card CTA placement.** If the "Create your fan card" CTA appears inline right after voting (current) instead of only via the section below, card creation rate among voters rises by ≥15% relative. Metric: `fan_card_create` ÷ voters. Guardrail: vote rate.
2. **WhatsApp copy framing.** Identity framing ("Made my DNW fan card from {city}…") beats generic ("Check out Dhanda Nyoliwala") on referral yield by ≥20% relative. Metric: `referred_visit` ÷ `share_click[whatsapp]`.
3. **City → Crew prefill.** Prefilling the requested city in the Crew form increases Crew registrations among city requesters by ≥10 percentage points. Metric: `fan_signup` ÷ visitors with `city_request`. Guardrail: form error rate.

Implementation note: assign variant by hashing the visitor ID (stable per browser), store it on each event as `variant`, compare in GA4. Needs ≈ a few hundred visitors per arm before reading results; do not call a winner earlier.

## Limitations: browser-local fan data and demo registrations

- Votes, city requests, fan cards and DNW Crew sign-ups are stored **only in the visitor's browser** (localStorage). They are not aggregated, not visible to the team, and lost if the browser storage is cleared.
- Poll percentages and "requested from this device" lists reflect **one device**, never a public tally.
- **DNW Crew is a demo**: no email is sent, nothing is stored server-side, and the data cannot be used to contact anyone.
- `/analytics` reads one browser's event log. Unique visitors there will usually be 1. Team-wide numbers require GA4 with consent, or a backend.
- Referral credit to the *sharer* requires joining `ref` across devices, which needs GA4 custom dimensions or a backend.
- Share attempts cannot confirm delivery (WhatsApp/clipboard). Only the native share sheet reports completion; downloads are counted separately and never as shares.
- Events logged before consent stay on-device; GA4 receives only events after "Allow" (plus one page view at that moment).
