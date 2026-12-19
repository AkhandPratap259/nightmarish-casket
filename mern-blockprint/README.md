# Blockprint — Printmaking Studio Press Booking

Day 46 of the daily MERN series (19 Dec 2026). Book a press bed at a
printmaking studio session — risograph posters, letterpress lockups,
screenprint masterclasses, etching clinics — each scored with a transparent
Press Fit Score against your preferred technique, the ink-coverage window
and your comfortable session length.

> Demo data: sessions, coverage index values and ratings are seeded on boot
> for demonstration. The coverage index is a demo value, not a live
> measurement of any real press.

## Press Fit Score (0–100, factors always sum exactly)

| Factor | Max | Rule |
| --- | ---: | --- |
| Technique affinity | 30 | Your preferred technique matches = 30, mismatch = 10, guest neutral = 15 (labelled "Guest score") |
| Ink-coverage window | 25 | Coverage index 70–90 = 25 (rich, not flooded), 55–69 or 91–100 = 16, otherwise 7 (under-inked) |
| Session-length comfort | 20 | Duration inside your comfort minutes = 20, else `max(2, round(comfort / duration × 20))`; guest neutral = 10 (labelled) |
| Printmaker rating | 15 | `round(ratingAvg / 5 × 15)` from real reviews, neutral 9 when unrated |
| Press beds open | 10 | `round(bedsLeft / bedsTotal × 10)` |

Worked example (seeded): **Bengaluru Two-Colour Riso Poster Run** — risograph,
60 minutes, coverage index 78, printmaker Meera Nair 5.0 from 1 review, 9 of
12 press beds open. Demo member (risograph, 90-minute comfort):
30 + 25 + 20 + 15 + 8 = **98/100**. The Coimbatore Riso Zine Sprint tops the
member list at 99; a guest sees the Bengaluru session at 73 with labelled
neutral personal factors.

## Features

- JWT auth with roles (member / printmaker / admin); admin can never be
  self-registered. Preferred technique, skill level and comfort minutes
  personalise every score.
- Atomic press-bed booking: a conditional update claims a bed only while
  `bedsLeft > 0`, so two members racing for the last bed produce exactly
  one winner (the loser gets 409); duplicates and full/cancelled sessions
  are 409, printmakers/admins cannot book (403), cancelling restores the bed.
- Booking pipeline booked → proofed (member) → on-press → completed (owning
  printmaker), advanced by button or swipe; the API enforces who may move
  each step.
- Printmaker publish-a-session flow (Sessions page and Dashboard) with
  validation (future start, beds 1–60, duration 15–600, technique/difficulty
  enums, coverage 0–100 all 400); owner/admin session cancel.
- Reviews need a non-cancelled booking, one per member per session; the
  printmaker rating is recomputed across all their sessions.
- Filters (search, technique, difficulty, max price, min beds) and sort by
  score / price / start / duration; role-scoped dashboard analytics with
  bento stat tiles and top fits.
- Socket.io live press wire: new sessions, bookings, advances and
  cancellations appear without a refresh.
- Design DNA N=46: Bauhaus primaries (red circle, blue square, yellow
  triangle) × risograph two-colour overprint with misregistered shadows and
  grain; kanban lanes by technique (landing) and by status (bookings) with
  bento score tiles; Playfair Display + DM Sans; CSS 3D carousel of featured
  sessions under a cursor spotlight; slide-stack route transition; precise
  minimal motion with reduced-motion, keyboard and visible-focus support.
  Signature moment: featured press sessions rotate on the Bauhaus 3D
  carousel, riso shadows offset, while the spotlight follows your cursor.

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

No MongoDB needed for the demo: without `MONGO_URI` the server falls back
to an in-memory MongoDB (x64-forced with a 60-second launch guard on
Windows ARM) and seeds demo data on boot. `server/.env` ships dev defaults
only — never put real secrets in it. In production the server refuses to
boot without `MONGO_URI` and a private `JWT_SECRET`, and serves the built
client from `client/dist`.

## Demo logins (password `demo1234` for all)

- Member — `member@blockprint.example` (Demo Member, risograph, 90-minute comfort)
- Printmaker — `printmaker@blockprint.example` (Meera Nair)
- Second printmaker — `arjun@blockprint.example` (Arjun Sethi)
- Admin — `admin@blockprint.example` (Ada Admin)
- Member — `rina@blockprint.example` (Rina Reader, letterpress, 45-minute comfort)

Seeded sessions: Bengaluru two-colour riso poster run, Hyderabad letterpress
type lockup, Pune screenprint masterclass, Chennai etching plate clinic,
Ahmedabad riso foundation studio, Jaipur woodtype poster press, Goa
screenprint monsoon ink lab, Coimbatore riso zine sprint.

## Deployment (Render)

Root directory `mern-blockprint/`, build command
`NODE_ENV=development npm run setup && npm run build`, start command
`npm start`. Set `MONGO_URI` (e.g. MongoDB Atlas) and a private
`JWT_SECRET` in the environment; the server then serves the API and the
built client from one port.

© 2026 Akhand
