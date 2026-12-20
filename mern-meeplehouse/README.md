# MeepleHouse — Board Game Café Table Booking

Day 47 of the daily MERN series (20 Dec 2026). Book a seat at a
board-game café table — engine-building strategy nights, party-game chaos
hours, cooperative campaigns, deduction clinics — each scored with a
transparent 0–100 Table Fit Score whose five factors are always shown and
always sum exactly to the score.

> Demo data, seeded fresh on boot. Complexity index values are seeded demo
> values for the scoring model, not measurements of any real game.

## The Table Fit Score

| Factor | Max | How it scores |
| --- | --- | --- |
| Genre affinity | 30 | Your preferred genre matches the table = 30, otherwise 10 (guests: labelled neutral 15) |
| Complexity window | 25 | Complexity index 35–65 = 25 (meaty but teachable), 20–34 or 66–85 = 16, otherwise 7 |
| Session-length comfort | 20 | Inside your comfort length = 20, scaled down past it (guests: labelled neutral 10) |
| Host rating | 15 | Host's review average scaled to 15; a new host starts at a neutral 9 |
| Seats open | 10 | Seats left ÷ seats total, scaled to 10 |

Worked example — the demo member (prefers strategy, 90-minute comfort) on
the Bengaluru Engine-Building Strategy Night (strategy, complexity 52,
90 minutes, host rated 5.0 from 1 review, 8 of 8 seats open):
30 + 25 + 20 + 15 + 10 = **100/100**, the top table on the landing page.

## Features

- JWT auth with member / host / admin roles; preferred genre, experience
  level and comfort length personalise every score.
- Atomic seat booking: a conditional update claims a seat only while one
  remains, so two members racing for the last seat produce exactly one
  winner (the loser gets a clean 409). Cancelling restores the seat.
- Booking pipeline booked → seated → playing → completed, advanced by
  button or swipe; the API enforces who may take each step (member seats
  themselves, the owning host starts and completes the game).
- Hosts publish game nights with server-side validation (future start,
  seats 1–60, duration 15–600, genre/difficulty enums, complexity 0–100)
  and can cancel their own sessions.
- Filters (search, genre, difficulty, max price, min seats) and sort by
  fit, price, start time or duration.
- Reviews need a booking, one per member per session; the host rating is
  recomputed across every session they lead.
- Socket.io live table wire: new sessions, bookings, advances and
  cancellations appear without a refresh.
- Role-scoped dashboard: bookings by status, genre, difficulty and
  location, seats open, booking value, average fit at booking, top fits.
- Design DNA N=47: Memphis pop (squiggles, confetti brights, tilted
  cards) × neo-brutalist (thick borders, hard offset shadows, flat
  colour); split screen with one sticky half plus story-mode slides;
  Bebas Neue + Karla; gooey SVG blobs that merge and follow the pointer,
  a scroll-velocity marquee of live tables; cross-zoom route transition;
  snappy spring motion. Signature moment: gooey meeple blobs merge around
  your pointer over the sticky hero while featured tables tilt past on
  the scrolling half.

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # app on http://localhost:5173
```

The server ships with a working dev `server/.env` in the zip. Cloning from
GitHub instead? Copy the example first: `cp server/.env.example server/.env`
— it holds placeholder values only, never real secrets. Without a
`MONGO_URI` the server falls back to an in-memory MongoDB (x64-forced on
Windows ARM, 60-second launch guard) and seeds demo data on boot.
Production refuses to start without a real `MONGO_URI` and a private
`JWT_SECRET`.

## Demo logins

Password for all demo accounts: `demo1234`

| Role | Email |
| --- | --- |
| Member (Demo Member) | member@meeplehouse.example |
| Host (Meera Nair) | host@meeplehouse.example |
| Admin (Ada Admin) | admin@meeplehouse.example |

Seeded tables: Bengaluru engine-building strategy night, Hyderabad party
games chaos hour, Pune cooperative campaign chapter one, Chennai deduction
& bluffing clinic, Ahmedabad first-timer strategy sampler, Jaipur social
deduction mega-table, Goa heavy euro marathon, Coimbatore cooperative
family quest.

© 2026 Akhand
