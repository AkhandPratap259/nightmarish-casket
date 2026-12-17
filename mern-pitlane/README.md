# PitLane — Karting Grand Prix Heat Booking

Day 44 of the daily MERN series (17 Dec 2026). Book a kart in a grand prix
heat, scored transparently against your preferred kart class, the
track-grip window and your comfortable heat length.

> Demo data: heats, grip index values and ratings are seeded on boot for
> demonstration. Grip index is a demo value, not live telemetry, and the
> track map layout is schematic (labelled values are the seeded data).

## The standout logic: Pit Fit Score (0–100)

Every heat is scored for the viewer, and the five factors always sum
exactly to the score:

| Factor | Max | How it is worked out |
| --- | --- | --- |
| Kart class affinity | 30 | Heat class matches the member's preferred class = 30, mismatch = 10, guest = neutral 15 (labelled "Guest score") |
| Track-grip window | 25 | Grip index 70–90 = 25 (the sweet spot), 55–69 or 91–100 = 16, otherwise 7 (slippery) |
| Heat-length comfort | 20 | Duration inside the member's comfort minutes = 20, longer heats scale down (floor 2), guest = neutral 10 |
| Marshal rating | 15 | `round(ratingAvg / 5 × 15)` from real reviews across all the marshal's heats; new marshal = 9 |
| Karts still open | 10 | `round(kartsLeft / kartsTotal × 10)` |

Worked example (seeded): **Rookie Grand Prix Under Lights** — rookie,
30 minutes, grip index 82, marshal Meera Nair 5.0 from 1 review, 9 of 12
karts left. Demo member (rookie, 45-minute comfort): 30 + 25 + 20 + 15 +
8 = **98**. Guest: 15 + 25 + 10 + 15 + 8 = **73**. Guest and member
scores differ honestly.

## Features

- JWT auth with member / marshal / admin roles; demo logins below.
  Registration captures preferred kart class, skill level and comfort
  minutes, which personalise every score.
- Atomic kart booking: a conditional update claims a kart only while
  `kartsLeft > 0`, so two drivers racing for the last kart produce
  exactly one winner (the loser gets 409). Duplicate booking 409;
  marshals/admins cannot book (403); cancelling restores the kart.
- Booking pipeline booked → briefed (member) → on-grid (owning marshal)
  → completed (owning marshal), advanced by button or swipe-drag on the
  booking cards; wrong role 403, advancing/cancelling a completed
  booking 409.
- Reviews only with a booking on that heat (403 otherwise), one per
  member (duplicate 409), rating 1–5; the marshal rating recomputes
  across all their heats.
- Marshal publish-a-heat flow with validation (past start, karts,
  duration, kart class, grip index 0–100 all 400); owner/admin cancel,
  other marshal 403, re-cancel 409.
- Filters (search, kart class, difficulty, max price, min karts) and
  sort by score / price / start.
- Role-scoped dashboard: totals, bookings by status / kart class /
  difficulty / location, top fits for the viewer.
- Socket.io pit wire: `heat:new`, `booking:new`, `booking:advanced`,
  `heat:cancelled` stream into a live strip in the UI.
- Design (Day 44 draw, N=44): broadcast sport (diagonals, score-bug
  graphics, chequer flashes) × clay 3D (chunky rounded surfaces, stacked
  shadows); infinite-canvas pan-and-zoom track map with a radial grip
  dial accent; Bricolage Grotesque + IBM Plex Sans; magnetic CTA buttons,
  drag-and-throw heat cards with inertia; shared-element morph from list
  to detail (View Transitions API with plain-navigation fallback);
  mechanical stepped motion throughout. Reduced-motion, keyboard and
  focus states are designed in; loading, empty, error and 404 states
  included.

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

The server uses `MONGO_URI` if set, otherwise an in-memory MongoDB
fallback (on Windows ARM it forces the x64 binary with a 60-second
launch guard). `server/.env` ships dev defaults only — never real
secrets. In production the server refuses to start without a real
`MONGO_URI` and a private `JWT_SECRET`, and serves the built client
from `client/dist` (`npm run setup && npm run build && npm start` from
the project root).

## Demo logins (password `demo1234`)

- Member: `member@pitlane.example` (Demo Member, rookie, 45-minute comfort)
- Marshal: `marshal@pitlane.example` (Meera Nair)
- Admin: `admin@pitlane.example` (Ada Admin)

Seeded heats: Bengaluru rookie grand prix under lights, Hyderabad sprint
shootout, Pune pro endurance, Chennai coastal endurance, Ahmedabad
rookie morning, Jaipur sunset sprint, Goa monsoon club heat, Coimbatore
family rookie cup — dates relative to seed time, varied classes,
difficulty, price and grip index.

© 2026 Akhand
