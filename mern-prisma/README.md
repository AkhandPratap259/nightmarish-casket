# Prisma — Glassblowing & Lampwork Studio

Day 39 of the daily MERN series. A glass studio booking platform: members
book torch and kiln stations for lampwork, fusing, borosilicate, marble,
vessel and neon sessions, then follow each piece through the annealer.

## Standout logic

- **Transparent Studio Fit Score (0–100)** on every session, with a
  per-factor breakdown that always sums to the score: technique affinity
  (30), level fit (25), palette match (20), instructor rating (15) and
  stations still open (10). Signed-in members are scored against their own
  favourite techniques, skill level and colours; guests get labelled
  neutral midpoints on the personal factors.
- **Atomic station booking**: one conditional update takes the station, so
  two members racing for the last station produce exactly one winner (the
  loser gets a clean 409). Cancelling returns the station.
- **Piece pipeline**: booked → shaped → annealing → ready. The maker marks
  their piece shaped; the instructor runs the annealer and signs it ready.
  Advance by button or swipe.
- **Reviews recompute the instructor's rating** across all their sessions.
- **Socket.io furnace wire**: new sessions, bookings and pipeline moves
  arrive live.

## Roles & demo logins

Password for every demo account: `demo1234`

| Role | Email |
| --- | --- |
| Member | `member@prisma.example` |
| Instructor (host) | `host@prisma.example` |
| Admin | `admin@prisma.example` |

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

With no `MONGO_URI` set, the server falls back to an in-memory MongoDB and
seeds demo data (8 sessions, 2 bookings, 1 review). `server/.env` ships dev
defaults only — never real secrets. On Windows ARM64 the in-memory MongoDB
binary is forced to x64 with a 60-second launch guard.

## Production

Root scripts: `npm run setup` (install server + client), `npm run build`
(Vite build into `client/dist`), `npm start` (server serves API + built
frontend). Production requires a real `MONGO_URI` and a private
`JWT_SECRET`; the server refuses to start without them.

## Design DNA (Day 39, MIXUP)

Aurora glass × Y2K chrome; radial/orbit hero combined with a pan-and-zoom
infinite canvas on the same page; Unbounded + Work Sans; pointer-reactive
particle field and a scroll-scrubbed molten-gather path; page-flip route
transitions; fluid-liquid motion. Reduced-motion, keyboard and focus states
are designed in.

© 2026 Akhand
