# Tidepool — Coastal Tide-Pool Safari & Marine Walk Booking

Day 43 of the daily MERN series. Guided rockpool, mangrove, estuary and
reef-flat walks along the Indian coast, each scored with a transparent
0–100 **Tide Fit Score** and booked atomically so two people racing for the
last spot cannot both win.

> Demo project: walks, tide heights, guides and reviews are seeded demo
> data, not real listings or a tide forecast. Nothing is collected on a
> walk and nothing should be taken from a real shore.

## The standout: Tide Fit Score (0–100, factors sum exactly)

| Factor | Max | How it is scored |
| --- | --- | --- |
| Habitat affinity | 30 | Walk habitat matches the member's preferred habitat = 30, mismatch = 10, guest = neutral 15 (labelled "Guest score") |
| Tide-window quality | 25 | Tide 0.3–0.9 m = 25 (low tide exposes the pools), 0.9–1.4 m or 0.1–0.3 m = 16, otherwise 7 (high water covers the habitat) |
| Duration comfort | 20 | Walk within the member's comfort minutes (default 120) = 20; longer scales as `round(comfort / duration × 20)`, floor 2; guest = neutral 10 |
| Guide rating | 15 | `round(ratingAvg / 5 × 15)` from real reviews; new guide = neutral 9 |
| Spots still open | 10 | `round(spotsLeft / spotsTotal × 10)` |

Worked example (seeded): **Haji Ali Rockpools at First Light** — rockpool,
90 minutes, tide 0.5 m, guide Meera Nair (5.0 from 1 review), 9 of 12 spots
left. Demo member (prefers rockpool, 120-minute comfort):
30 + 25 + 20 + 15 + 8 = **98**. Guest: 15 + 25 + 10 + 15 + 8 = **73**.
Guest and member scores differ honestly; guests never get a pretend
personal score.

## Features

- JWT auth with member / guide / admin roles; register with preferred
  habitat, fitness level and comfort minutes.
- Atomic spot booking (conditional update `spotsLeft > 0` + status
  active), cancel restores the spot, duplicate booking 409, guides/admins
  cannot book (403).
- Booking pipeline booked → checked-in (member) → wading (owning guide)
  → completed (owning guide), with button and swipe-drag advance.
- Reviews only after a booking exists (403 otherwise), one per member per
  walk (409), rating 1–5 (400); guide rating recomputed across all their
  walks.
- Guide walk creation with validation (past start, 0 spots, 0 duration,
  bad habitat, tide outside 0–5 m all 400); owner/admin cancel, other
  guide 403, re-cancel 409.
- Filters (search, habitat, difficulty, max price, min spots) and sort by
  score / price / start; walk detail shows all five factors.
- Socket.io tide wire: `walk:new`, `booking:new`, `booking:advanced`,
  `walk:cancelled`, shown as a live feed in the UI.
- Role-scoped dashboard: totals, bookings by status / habitat /
  difficulty / location, top walks, average score at booking.
- Design: aurora glass (frosted panels over moving sea-glass gradients)
  × Y2K chrome (metallic bubbles, star sparkles, pills); timeline-spine
  landing with a chrome tide marker travelling the spine as you scroll
  (each node's bubble sits on a 0–2.5 m tide track at the walk's real
  seeded tide height — track scale schematic, heights labelled);
  split-screen detail with a sticky score panel; Space Grotesk +
  JetBrains Mono; shared-element morph list → detail (View Transitions
  API with fallback), scramble headline (accessible, aria-hidden glyphs),
  circular reveal route transition from the click point, playful bounce
  motion. Reduced motion disables all of it.

## Demo logins (password `demo1234`)

- Member — `member@tidepool.example` (Demo Member, prefers rockpool,
  moderate fitness, 120-minute comfort)
- Guide — `guide@tidepool.example` (Meera Nair); second guide
  `arjun@tidepool.example` (Arjun Pillai)
- Admin — `admin@tidepool.example` (Ada Admin)

Seeded walks: Mumbai Haji Ali rockpools, Kochi mangroves, Rameswaram reef
flat, Sundarbans estuary, Goa laterite pools, Puducherry promenade pools,
Visakhapatnam reef shelf, Alibaug mangrove nursery — dates relative to
seed time.

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

The server uses `MONGO_URI` when set and falls back to an in-memory
MongoDB for local development (seeded fresh on boot). `server/.env` ships
development defaults only — never real secrets. On Windows ARM, the
in-memory MongoDB binary is forced to x64 with a 60-second launch guard;
if Vite's Rollup binary is blocked by Smart App Control, allow it or run
the production build instead.

## Production (Render-ready)

```bash
npm run setup   # install server + client
npm run build   # build the client
npm start       # node server/server.js — serves client/dist
```

Production requires `MONGO_URI` and a private `JWT_SECRET` (the server
refuses to boot with the dev secret).
