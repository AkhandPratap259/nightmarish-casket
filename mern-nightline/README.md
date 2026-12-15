# Nightline — Overnight Train Berth Booking

A full-stack MERN booking board for overnight trains: browse the departure
board, see a transparent Berth Fit Score for every train, claim a berth
atomically, and follow the booking from booked to arrived.

![Stack](https://img.shields.io/badge/MERN-React%20%2B%20Express%20%2B%20MongoDB-0a0f0a)

## Run it

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # app on http://localhost:5173
```

Or from this folder: `npm run setup` once, then `npm start` after
`npm run build` (the server serves `client/dist` when it exists).

No MongoDB handy? Without `MONGO_URI` the server falls back to an in-memory
MongoDB and seeds demo data on boot. `server/.env` ships dev defaults only —
set a real `MONGO_URI` and a private `JWT_SECRET` for production (the server
refuses to boot in production without them).

## Demo logins

Password for all three: `demo1234`

| Role | Email |
| --- | --- |
| Member — Demo Member | `member@nightline.example` |
| Conductor — Ravi Menon | `conductor@nightline.example` |
| Admin — Ada Admin | `admin@nightline.example` |

A second conductor (Sana Iqbal, `sana@nightline.example`) is seeded too.

## Features

- **Transparent 0–100 Berth Fit Score** on every departure, with the five
  factors shown in full and always summing to the score: berth preference
  match 30 (your preferred berth vs what the coach offers; guests get a
  labelled neutral 15), departure-window comfort 25 (evening / late-night
  vs the real departure hour), journey-length comfort 20 (duration vs your
  comfort minutes, scaled past it), conductor rating 15, berths open 10.
- **Atomic berth booking** — a conditional update claims the berth only
  while one remains, so two people racing for the last berth produce exactly
  one winner and one honest 409. Cancelling restores the berth; duplicates
  409; conductors cannot book (403); cancelled departures refuse bookings
  (409).
- **Booking pipeline** booked → checked-in → boarded → arrived, with
  role-guarded steps (the member checks in, the conductor boards and marks
  arrival), advanced by button or by swiping the card right.
- **Reviews** only after a booking (403 otherwise), one per member (409 on a
  second), rating 1–5 validated, and the conductor's average recomputed
  across every departure they run.
- **Conductor flow** to publish departures with validation (future
  departure, berths 1–200, duration 60–2400 minutes, coach and berth types);
  owner/admin departure cancellation.
- **Filters and sorts**: search, from/to city, coach, max price, minimum
  berths open; sort by score, price or departure time.
- **Generative route-signal canvas**: one waveform per live departure —
  amplitude from berths open, frequency from journey duration, colour from
  the Berth Fit Score. It reads the real API data and is labelled schematic.
- **Live signal wire** over Socket.io: new departures, bookings, pipeline
  moves and cancellations appear as they happen.
- **Role-scoped dashboard**: bookings by status, coach, route and departure
  city, top Berth Fit departures, berths open, booking value.
- Eight seeded overnight departures (Delhi–Jaipur to Pune–Madgaon), dated
  relative to seed time so the timetable never goes stale.

## Design

Design DNA N=42, a MIXUP day: terminal noir (phosphor green and amber on
near-black, scanlines, monospace accents) layered with newsprint tabloid
(halftone dots, timetable clippings, shouting serif headlines); the landing
page combines full-screen story slides with a collage of overlapping tilted
clippings on the same page; Cormorant Garamond + Outfit; a generative canvas
background drawn from live departure data plus SVG displacement distortion
on card and headline hover; a curtain-wipe route transition; slow cinematic
motion throughout. One `h1` per page, skip link, visible focus,
`prefers-reduced-motion` respected (curtain, displacement and canvas
animation all stand down), responsive 320–1440 with no horizontal overflow.

Honest note: the route-signal canvas is a schematic — its waveforms are
computed from each departure's real berths, duration and score, not recorded
from any actual railway signal.

## Tech

React + Vite client; Express + MongoDB/Mongoose API; Socket.io live updates;
JWT auth with member/conductor/admin roles; bcrypt password hashing.

© 2026 Akhand
