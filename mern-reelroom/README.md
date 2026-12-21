# ReelRoom — Community Film Society Screening Booking

Day 48 of the daily MERN series (21 Dec 2026). Book a seat at a community
film-society screening — noir nights, documentary mornings, animation after
dark, restored classics — each scored with a transparent Screen Fit Score
that shows its working.

## The standout feature: Screen Fit Score

Every screening carries a 0–100 Screen Fit Score with a per-factor
breakdown. The factors always sum exactly to the score.

| Factor | Max | How it works |
| --- | --- | --- |
| Genre affinity | 30 | 30 if the screening matches your preferred genre, 10 if not, a labelled neutral 15 for guests |
| Print condition | 25 | The print-condition index (0–100) of the society print, scaled linearly |
| Runtime comfort | 20 | Full 20 inside your comfortable runtime, tapering by ratio beyond it; neutral 10 for guests |
| Curator rating | 15 | The curator's review average scaled to 15; a new curator starts at a neutral 9 |
| Seats open | 10 | The share of seats still open |

Worked example — the seeded Bengaluru noir night for the demo member
(preferred genre noir, runtime comfort 120 minutes, 96-minute film,
print-condition index 96, curator rated 5.0 from 1 review, 24 of 24 seats
open): 30 + 24 + 20 + 15 + 10 = **99**.

Print-condition index values are seeded demo data describing the society's
own prints, not measurements of any real film.

## Features

- JWT auth with member / curator / admin roles; preferred genre, audience
  level and runtime comfort personalise every score.
- Screening catalogue with search, genre and audience filters, max-price and
  min-seats filters, and sorting by fit, price, start time or duration.
- Atomic seat booking: a conditional update claims the seat, so two members
  racing for the last seat produce exactly one winner and one 409.
  Duplicate bookings are a clean 409; cancelling restores the seat.
- Booking pipeline reserved → checked-in → screening → completed, advanced
  by button or swipe, with role checks per step (the member checks in, the
  owning curator starts and completes the screening).
- Reviews need a booking, one per member per screening; the curator rating
  is recomputed across every screening they programme.
- Curator/admin publish-a-screening flow with server-side validation
  (genre, audience, future start, seats, price, print-condition index).
- Role-scoped dashboard: bookings by status, genre and audience, seats open,
  booking value, average fit at booking, top screenings by fit.
- Socket.io reel wire: new screenings, seat reservations, pipeline advances
  and cancellations appear live.

## Design

Day 48 Design DNA (numbered draw, see the series design ledger): A19
Risograph print (two-colour overprint, misregistered shadows, grain) with
A9 Bauhaus primaries shapes; B4 sticky stacking cards and B11 timeline
spine combined on the same landing page (MIXUP day); C3 Syne + Manrope;
D18 mouse-follow image trail and D4 scroll-pinned storytelling; E7 blur
dissolve route transition; F2 slow cinematic motion. Signature moment:
risograph poster stamps paste themselves along your pointer path across the
hero while the featured posters stack over each other below. Reduced-motion
and full keyboard use are respected; loading, empty, error and 404 states
are designed.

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
| Member | member@reelroom.example |
| Curator | curator@reelroom.example |
| Admin | admin@reelroom.example |

## API

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/sessions` (filters: `q`, `genre`, `difficulty`, `maxPrice`,
  `minSeats`, `sort`), `GET /api/sessions/:id`
- `POST /api/sessions` (curator/admin), `PATCH /api/sessions/:id/cancel`
- `GET /api/bookings`, `POST /api/bookings`,
  `PATCH /api/bookings/:id/advance`, `PATCH /api/bookings/:id/cancel`
- `POST /api/reviews`, `GET /api/reviews/session/:id`
- `GET /api/dashboard/analytics`

© 2026 Akhand
