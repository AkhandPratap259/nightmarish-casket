# Waymark — Guided Trail & Hike Booking

Day 40 of the daily MERN series. A guided-hike booking platform: hikers book
spots on guide-led ridge, forest, waterfall, alpine, coastal, valley, desert
and canyon hikes, then follow each booking from trailhead to completion.

## Standout logic

- **Transparent Trail Fit Score (0–100)** on every hike, with a per-factor
  breakdown that always sums to the score: terrain affinity (30), fitness fit
  (25, hike difficulty vs your skill level), distance comfort (20, hike
  distance vs your comfort distance in km), guide rating (15) and spots still
  open (10). Signed-in hikers are scored against their own favourite terrains,
  skill level and comfort distance; guests get labelled neutral midpoints on
  the personal factors.
- **Atomic spot booking**: one conditional update takes the spot, so two
  hikers racing for the last spot produce exactly one winner (the loser gets
  a clean 409). Cancelling returns the spot. Guides cannot book hikes.
- **Hike pipeline**: booked → briefed → on-trail → completed. The guide
  briefs the group and signs the hike completed; the hiker confirms they are
  on the trail. Advance by button or swipe.
- **Reviews recompute the guide's rating** across all their hikes, and only
  hikers who booked a spot can review.
- **Elevation profiles** are drawn from each hike's real distance and
  elevation-gain figures (schematic ridge shape, summit scaled to the gain).
- **Socket.io trail wire**: new hikes, bookings and pipeline moves arrive live.

## Roles & demo logins

Password for every demo account: `demo1234`

| Role | Email |
| --- | --- |
| Member (hiker) | `member@waymark.example` |
| Guide (host) | `host@waymark.example` |
| Admin | `admin@waymark.example` |

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

With no `MONGO_URI` set, the server falls back to an in-memory MongoDB and
seeds demo data (8 hikes, 2 bookings, 1 review). `server/.env` ships dev
defaults only — never real secrets. On Windows ARM64 the in-memory MongoDB
binary is forced to x64 with a 60-second launch guard.

## Production

Root scripts: `npm run setup` (install server + client), `npm run build`
(Vite build into `client/dist`), `npm start` (server serves API + built
frontend). Production requires a real `MONGO_URI` and a private
`JWT_SECRET`; the server refuses to start without them.

## Design DNA (Day 40)

Editorial ivory and ink with organic nature (blob shapes, contour lines,
earth grain); swipeable card-deck stack hero with a masonry trail journal;
Archivo Black + Archivo; 3D tilt cards with depth layers and FLIP reorder
animations on filter/sort; slide-stack route transitions; precise minimal
motion. Reduced-motion, keyboard and focus states are designed in.

© 2026 Akhand
