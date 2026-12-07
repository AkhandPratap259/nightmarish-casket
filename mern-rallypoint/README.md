# RallyPoint — Pickup Sports & Court Booking

A MERN app for neighbourhood pickup sport. Book a court by the hour — one
slot, one winner — then throw your players onto the pitch and let a
transparent balance score tell you if the sides are fair.

## What it does

- **Risograph + Bauhaus landing** — an asymmetric 12-column editorial hero
  with misregistered two-colour display type, Bauhaus shapes, a scrolling
  marquee, and a live stat strip computed from real courts, games and
  bookings (no invented numbers).
- **Sidebar workspace** — the courts page is a three-pane workspace with
  draggable dividers: court list, court detail with an hour-by-hour slot
  grid, and your bookings. Panes stack on narrow screens.
- **Atomic slot booking** — a court, date and hour can be claimed by exactly
  one booking. The claim is a partial unique index on confirmed bookings, so
  two concurrent requests for the same slot have exactly one winner; the
  loser gets a 409 that names the slot. Cancelling frees the hour at once.
- **Team builder with drag-and-throw** — player cards are thrown onto pitch
  positions with inertia (they keep travelling after release, then spring
  home if they miss). Every position also has a keyboard menu, so the same
  result is reachable without a pointer.
- **Transparent 0–100 team-balance score** — every side shows the maths
  factor by factor: skill spread (40), position coverage (25), stamina (20),
  experience mix (15). A snake-draft split suggests two fair squads with a
  fairness figure and a verdict.
- **Games** — create an open pickup game, join or leave it, and build its
  two sides (Reds / Blues) on a code-drawn pitch diagram for the sport.
- **Roles** — player (book, join, build teams), organiser (list courts,
  create games, mark bookings complete), admin (everything, plus all
  bookings).
- **Live feed** — Socket.io announcements for bookings, cancellations,
  games, joins and team changes, shown on the desk.
- **The desk** — live figures (courts, confirmed bookings, revenue, open
  games), courts by sport, a games leaderboard and upcoming games.

## Standout feature

The atomic slot claim plus the transparent balance score. A booking is not
a form that hopes for the best: the slot is claimed by a database-level
unique index, race-tested so two people hitting "Book" at the same second
cannot both win. And a team's balance is never a mystery number — the gauge
shows every factor and its points, so a captain can see exactly what to fix.

## Tech stack

- **Backend:** Express, Mongoose, JWT auth, Socket.io, mongodb-memory-server
  (in-memory fallback with a real Atlas URI option)
- **Frontend:** React + Vite, react-router-dom, Socket.io client

## Run it locally

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

Server on http://localhost:5000, client on http://localhost:5173.

## Demo accounts

Password for all three: `RallyPoint123!`

| Role | Email |
|---|---|
| Player — Demo Player | player@rallypoint.example |
| Organiser — Ollie | organiser@rallypoint.example |
| Admin — Ada | admin@rallypoint.example |

## Design

Day 34 of the daily MERN series. Design DNA: Risograph print (two-colour
overprint, misregistration, grain) with Bauhaus primaries; sidebar workspace
with resizable panes + asymmetric 12-column editorial; Playfair Display +
DM Sans; drag-and-throw cards with inertia + magnetic buttons and cursor;
blur-dissolve transitions; fluid liquid motion.

## Deploy

See `DEPLOYMENT_GUIDE.md` in the goal workspace. Root `package.json` has
`setup` / `build` / `start`; the server serves the built frontend from
`client/dist` in production and requires `MONGO_URI` + a private
`JWT_SECRET` there.
