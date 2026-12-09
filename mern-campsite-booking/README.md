# StarCamp — Dark-Sky Campsite Booking Platform

Day 36 of the daily MERN series. Book a pitch under India's darkest skies:
every campsite carries a transparent 0–100 **Sky & Stay score** computed from
real data — Bortle darkness (35), tonight's moon phase from real synodic-cycle
maths (25), elevation (15), distance from city glow (15) and value against the
median site (10). The factor breakdown is shown on every card, so the maths
behind the number is always visible.

## Standout feature — atomic pitch claims

A booking claims one pitch for a date range with a single atomic
`findOneAndUpdate`: it only succeeds when no overlapping reservation exists
for that pitch. Two concurrent requests for the last free pitch cannot both
win — the loser gets a clean 409. Cancelling frees the pitch immediately.
The race is covered by the API test (`/tmp/starcamp-api-test.mjs`, 49 checks).

## Stack

- **Server** — Express + Mongoose + Socket.io, JWT auth with camper / host /
  admin roles. In-memory MongoDB in dev (mongodb-memory-server); set
  `MONGO_URI` for a real database.
- **Client** — React + Vite + react-router-dom. Observatory-space theme with a
  synthwave secondary, Space Grotesk + JetBrains Mono, a CSS 3D carousel of
  featured sites, a cursor-spotlight starfield, a swipeable site deck,
  curtain-wipe route transitions and slow cinematic motion throughout.

## Run locally

```bash
cd server && npm install && npm run dev    # API on http://localhost:5000
cd client && npm install && npm run dev    # app on http://localhost:5173
```

Demo logins (password `StarCamp123!`):

| Role | Email |
| --- | --- |
| Camper | camper@starcamp.example |
| Host | host@starcamp.example |
| Admin | admin@starcamp.example |

## Deploy (Render + Atlas)

Same shape as the other projects in this repo: one Render web service pointed
at this folder, build command
`NODE_ENV=development npm run setup && npm run build`, start command
`npm start`, with `MONGO_URI`, a private `JWT_SECRET` and `NODE_ENV=production`
set in Render. See the series deployment guide in the goal workspace.

## What it covers

JWT auth with roles, 8 seeded dark-sky campsites, transparent 0–100 Sky &
Stay scores with per-factor breakdown, moon tonight from real phase maths,
atomic pitch booking with race-tested single-winner claims, overlap 409s,
hold-to-confirm ordering, availability strip for the next 14 nights, reviews
with recomputed averages, Kanban stay pipeline with swipe-to-advance, host /
admin dashboard with bookings-by-site and revenue, Socket.io live booking
wire, and a swipeable shortlist deck.

© 2026 Akhand
