# Draftline — Architecture Drawing Review Booking

Day 45 of the daily MERN series (18 Dec 2026). Book a seat at an
architecture drawing review — housing crits, civic sections, interior
details — scored transparently against your preferred discipline, the
drawing-detail window and your comfortable session length.

> Demo data: sessions, detail index values and ratings are seeded on boot
> for demonstration. Detail index is a demo value, not a live measurement,
> and the hero plan drawing is schematic (labelled values are seeded data).

## The standout logic: Draft Fit Score (0–100)

Every session is scored for the viewer, and the five factors always sum
exactly to the score:

| Factor | Max | How it is worked out |
| --- | --- | --- |
| Discipline affinity | 30 | Session discipline matches the member's preferred discipline = 30, mismatch = 10, guest = neutral 15 (labelled "Guest score") |
| Drawing-detail window | 25 | Detail index 70–90 = 25 (resolved, not over-drawn), 55–69 or 91–100 = 16, otherwise 7 (under-resolved) |
| Session-length comfort | 20 | Duration inside the member's comfort minutes = 20, longer sessions scale down (floor 2), guest = neutral 10 |
| Architect rating | 15 | `round(ratingAvg / 5 × 15)` from real reviews across all the architect's sessions; new architect = 9 |
| Seats still open | 10 | `round(seatsLeft / seatsTotal × 10)` |

Worked example (seeded): **Bengaluru Courtyard Housing Crit** — housing,
45 minutes, detail index 82, architect Kavita Rao 5.0 from 1 review, 9 of
12 seats left. Demo member (housing, 60-minute comfort):
30 + 25 + 20 + 15 + 8 = **98**. Guest: 15 + 25 + 10 + 15 + 8 = **73**.
Guest and member scores differ honestly.

## Features

- JWT auth with member / architect / admin roles; demo logins below.
  Registration captures preferred discipline, experience level and comfort
  minutes, which personalise every score.
- Atomic seat booking: a conditional update claims a seat only while
  `seatsLeft > 0`, so two members racing for the last seat produce exactly
  one winner (the loser gets 409). Duplicate booking 409;
  architects/admins cannot book (403); cancelling restores the seat.
  Booking is confirmed by press-and-hold (0.8 s) in the modal.
- Booking pipeline booked → briefed (member) → in review (owning
  architect) → completed (owning architect), advanced by button or
  swipe-drag on the booking cards; wrong role 403, advancing/cancelling a
  completed booking 409.
- Reviews only with a booking on that session (403 otherwise), one per
  member (duplicate 409), rating 1–5; the architect rating recomputes
  across all their sessions.
- Architect publish-a-session flow with validation (past start, seats,
  duration, discipline, detail index 0–100 all 400); owner/admin cancel,
  other architect 403, re-cancel 409.
- Filters (search, discipline, difficulty, max price, min seats) and sort
  by score / price / start.
- Role-scoped dashboard: totals, bookings by status / discipline /
  difficulty / location, top fits for the viewer.
- Socket.io draft wire: `session:new`, `booking:new`,
  `booking:advanced`, `session:cancelled` stream into a live strip.
- Design (Day 45 draw, N=45, MIXUP): Swiss grid (strict grid, red/black)
  × blueprint technical (cyan on navy, dimension lines, grid paper);
  asymmetric 12-column editorial hero with magazine-spread overlapping
  blocks on the same page; Rubik Mono One + Rubik; hold-to-confirm and
  swipe gestures, multi-layer parallax; glitch-cut route transition;
  fluid-liquid motion. Signature moment: hold to pin the sheet — the
  blueprint title block pins and reveals the top session's five factors,
  its detail index drawn as a red dimension line.

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

The server uses `MONGO_URI` when set, otherwise an in-memory MongoDB
(x64-forced with a 60-second guard on Windows ARM) seeded with demo data.
`server/.env` ships dev defaults only — never put real secrets in it.
Production requires a real `MONGO_URI` and a private `JWT_SECRET`.

## Demo logins (password `demo1234`)

- Member — `member@draftline.example` (housing, 60-minute comfort)
- Architect — `architect@draftline.example` (Kavita Rao)
- Admin — `admin@draftline.example`
- Second architect — `rohan@draftline.example` (Rohan Mehta)

Seeded sessions: Bengaluru courtyard housing crit, Hyderabad civic
section review, Pune interior detail masterclass, Chennai landscape site
plan clinic, Ahmedabad housing foundation studio, Jaipur civic facade
review, Goa interior monsoon retrofit, Coimbatore housing portfolio crit.

© 2026 Akhand
