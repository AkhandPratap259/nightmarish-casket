# NeonGrid — Retro Arcade and Synth Night Booking

Day 49 of the daily MERN series (22 Dec 2026). Book a station at a retro
arcade and synth night — racing heats, rhythm cabinets, puzzle ladders,
versus brackets — each scored with a transparent Cabinet Fit Score that
shows its working.

## The standout feature: Cabinet Fit Score

Every arcade night carries a 0–100 Cabinet Fit Score with a per-factor
breakdown. The factors always sum exactly to the score.

| Factor | Max | How it works |
| --- | --- | --- |
| Genre affinity | 30 | 30 if the night matches your preferred genre, 10 if not, a labelled neutral 15 for guests |
| Cabinet condition | 25 | The cabinet-condition index (0–100) of the machine, scaled linearly |
| Session comfort | 20 | Full 20 inside your comfortable session length, tapering by ratio beyond it; neutral 10 for guests |
| Host rating | 15 | The host's review average scaled to 15; a new host starts at a neutral 9 |
| Stations open | 10 | The share of stations still open |

Worked example — the seeded Bengaluru Midnight Grand Prix for the demo
player (preferred genre racing, session comfort 120 minutes, 96-minute
night, cabinet-condition index 96, host rated 5.0 from 1 review, 24 of 24
stations open): 30 + 24 + 20 + 15 + 10 = **99**.

Cabinet-condition index values are seeded demo data describing the arcade's
own cabinets, not measurements of any real machine.

## Features

- JWT auth with player / host / admin roles; preferred genre, experience
  level and session comfort personalise every score.
- Arcade-night catalogue with search, genre and audience filters, max-price
  and min-stations filters, and sorting by fit, price, start time or duration.
- Atomic station booking: a conditional update claims the station, so two
  players racing for the last station produce exactly one winner and one
  409. Duplicate bookings are a clean 409; cancelling restores the station.
- Booking pipeline reserved → checked-in → playing → completed, advanced
  by button or swipe, with role checks per step (the player checks in, the
  owning host starts and completes play).
- Reviews need a booking, one per player per night; the host rating is
  recomputed across every night they run.
- Host/admin publish-an-arcade-night flow with server-side validation
  (genre, audience, future start, stations, price, cabinet-condition index).
- Role-scoped dashboard: bookings by status, genre and audience, stations
  open, booking value, average fit at booking, top nights by fit.
- Socket.io neon wire: new nights, station reservations, pipeline advances
  and cancellations appear live.

## Design

Day 49 Design DNA (numbered draw, see the series design ledger): A6
Synthwave 80s (neon gradients, striped sun, grid horizon) with A16
Observatory space (deep navy, star fields, orbit lines); B12 magazine
spread with overlapping blocks as the primary layout and B16 infinite
canvas with pan and zoom as the accent; C7 Anton + Barlow; D11
pointer-reactive particle field and D13 scroll-scrubbed SVG path; E10 page
flip route transition; F3 playful bounce motion. Signature moment: a
pointer-reactive neon particle field scatters around your cursor under a
striped synthwave sun while the cover-story block overlaps the grid floor.
Reduced-motion and full keyboard use are respected; loading, empty, error
and 404 states are designed.

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # app on http://localhost:5173
```

Copy `server/.env.example` to `server/.env` first (`cp .env.example .env`)
and set your own values; the example file holds placeholders only. Without
`MONGO_URI` the server falls back to an in-memory MongoDB (x64-forced with
a 60-second launch guard on Windows ARM) and seeds demo data on boot. Note:
Smart App Control on Windows ARM can block Vite's Rollup binary.

## Demo logins

Password for all demo accounts: `demo1234`

| Role | Email |
| --- | --- |
| Player | player@neongrid.example |
| Host | host@neongrid.example |
| Admin | admin@neongrid.example |

## API

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/sessions` (filters: `q`, `genre`, `difficulty`, `maxPrice`,
  `minStations`, `sort`), `GET /api/sessions/:id`
- `POST /api/sessions` (host/admin), `PATCH /api/sessions/:id/cancel`
- `GET /api/bookings`, `POST /api/bookings`,
  `PATCH /api/bookings/:id/advance`, `PATCH /api/bookings/:id/cancel`
- `POST /api/reviews`, `GET /api/reviews/session/:id`
- `GET /api/dashboard/analytics`

© 2026 Akhand
