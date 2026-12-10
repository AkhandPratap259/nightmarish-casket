# RideLoop — Neighbourhood Carpool & Commute Rides

Day 37 of the daily MERN series. Share a seat on the daily run to work:
every ride carries a transparent 0–100 **Ride Score** computed from real
data — driver rating (30), price against the median seat fare (25), seats
still free (15), route directness (15) and CO₂ saved per seat (15). The
factor breakdown is shown on every card, so the maths behind the number is
always visible.

## Standout feature — atomic seat claims

A booking claims seats with a single atomic `findOneAndUpdate`: it only
succeeds when the ride still has at least the requested seats left. Two
concurrent requests for the last seat cannot both win — the loser gets a
clean 409. Cancelling restores the seats immediately. The race is covered
by the API test (`/tmp/rideloop-api-test.mjs`, 52 checks).

## Stack

- **Server** — Express + Mongoose + Socket.io, JWT auth with rider / driver /
  admin roles. In-memory MongoDB in dev (mongodb-memory-server); set
  `MONGO_URI` for a real database.
- **Client** — React + Vite + react-router-dom. Pastel-dopamine theme with a
  dark-luxury secondary, DM Serif Display + DM Sans, a scroll-velocity
  marquee of live rides, gooey SVG blobs in the hero, a collage of tilted
  ride cards, sticky-stacking how-it-works cards, a swipeable ride deck,
  cross-zoom route transitions and playful-bounce motion throughout.

## Run locally

```bash
cd server && npm install && npm run dev    # API on http://localhost:5000
cd client && npm install && npm run dev    # app on http://localhost:5173
```

Demo logins (password `RideLoop123!`):

| Role | Email |
| --- | --- |
| Rider | rider@rideloop.example |
| Driver | driver@rideloop.example |
| Admin | admin@rideloop.example |

## Deploy (Render + Atlas)

Same shape as the other projects in this repo: one Render web service pointed
at this folder, build command
`NODE_ENV=development npm run setup && npm run build`, start command
`npm start`, with `MONGO_URI`, a private `JWT_SECRET` and `NODE_ENV=production`
set in Render. See the series deployment guide in the goal workspace.

## What it covers

JWT auth with roles, 8 seeded commuter rides, transparent 0–100 Ride Scores
with per-factor breakdown, atomic seat booking with race-tested
single-winner claims, seat-restore on cancel, hold-to-confirm booking,
reviews that recompute the ride score, a Kanban booking pipeline with
swipe-to-advance, driver offer-a-ride flow, rider / driver / admin
dashboard with bookings-by-route, CO₂ saved and top rides, Socket.io live
ride wire, and a swipeable shortlist deck.

© 2026 Akhand
