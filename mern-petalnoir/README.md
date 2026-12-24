# PetalNoir — Floral Atelier Workshop Booking

Day 50 of the daily MERN series (23 Dec 2026). Book a seat at a floral
atelier workshop — romantic, wild, minimal or ikebana — each scored with a
transparent Bloom Fit Score that shows its working.

## The standout feature: Bloom Fit Score

Every workshop carries a 0–100 Bloom Fit Score with a per-factor
breakdown. The factors always sum exactly to the score.

| Factor | Max | How it works |
| --- | --- | --- |
| Style affinity | 30 | 30 if the workshop matches your preferred style, 10 if not, a labelled neutral 15 for guests |
| Stem freshness | 25 | The stem-freshness index (0–100) of the stems, scaled linearly |
| Session comfort | 20 | Full 20 inside your comfortable session length, tapering by ratio beyond it; neutral 10 for guests |
| Florist rating | 15 | The florist's review average scaled to 15; a new florist starts at a neutral 9 |
| Seats open | 10 | The share of seats still open |

Worked example — the seeded Bengaluru Blush Rose Atelier for the demo
member (preferred style romantic, session comfort 120 minutes, 96-minute
workshop, stem-freshness index 96, florist rated 5.0 from 1 review, 24 of
24 seats open): 30 + 24 + 20 + 15 + 10 = **99**.

Stem-freshness index values are seeded demo data describing the atelier's
own stems, not measurements of any real flowers.

## Features

- JWT auth with member / florist / admin roles; preferred style, experience
  level and session comfort personalise every score.
- Workshop catalogue with search, style and audience filters, max-price
  and min-seats filters, and sorting by fit, price, start time or duration.
- Atomic seat booking: a conditional update claims the seat, so two
  members reaching for the last seat produce exactly one winner and one
  409. Duplicate bookings are a clean 409; cancelling restores the seat.
- Booking pipeline reserved → checked-in → arranging → completed, advanced
  by button or swipe, with role checks per step (the member checks in, the
  owning florist starts arranging and completes).
- Reviews need a booking, one per member per workshop; the florist rating
  is recomputed across every workshop they run.
- Florist/admin publish-a-workshop flow with server-side validation
  (style, audience, future start, seats, price, stem-freshness index).
- Role-scoped dashboard: bookings by status, style and audience, seats
  open, booking value, average fit at booking, top workshops by fit.
- Socket.io petal wire: new workshops, seat reservations, pipeline
  advances and cancellations appear live.

## Design

Day 50 Design DNA (numbered draw, see the series design ledger): A20
Pastel dopamine (pill UI, playful pastel gradients) with A10 Dark luxury
(black surfaces, gold hairlines, high-contrast serif); B14 sidebar
workspace with resizable panes as the primary layout and B5 asymmetric
12-column editorial as the accent; C1 Fraunces + Inter; D5 3D tilt cards
with depth layers and D7 FLIP reorder animations on sort; E5
shared-element morph route transition; F4 mechanical stepped motion.
Signature moment: pastel bouquet cards tilt in 3D with layered petals over
a black-and-gold atelier workspace whose sidebar pane resizes by drag or
keyboard, and sorting FLIP-animates the cards into their new order.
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
| Member | member@petalnoir.example |
| Florist | florist@petalnoir.example |
| Admin | admin@petalnoir.example |

## API

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/sessions` (filters: `q`, `style`, `difficulty`, `maxPrice`,
  `minSeats`, `sort`), `GET /api/sessions/:id`
- `POST /api/sessions` (florist/admin), `PATCH /api/sessions/:id/cancel`
- `GET /api/bookings`, `POST /api/bookings`,
  `PATCH /api/bookings/:id/advance`, `PATCH /api/bookings/:id/cancel`
- `POST /api/reviews`, `GET /api/reviews/session/:id`
- `GET /api/dashboard/analytics`

© 2026 Akhand
