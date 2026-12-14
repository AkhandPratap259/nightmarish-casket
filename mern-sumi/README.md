# Sumi — Calligraphy & Ink Painting Studio

A full-stack MERN studio for calligraphy and sumi-e ink painting sessions:
browse the calendar, see a transparent Stroke Fit Score for every session,
book a seat atomically, and follow the booking from booked to completed.

![Stack](https://img.shields.io/badge/MERN-React%20%2B%20Express%20%2B%20MongoDB-1c1a17)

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
| Member — Demo Member | `member@sumi.example` |
| Instructor — Yuki Tanaka | `host@sumi.example` |
| Admin — Ada Admin | `admin@sumi.example` |

A second instructor (Mei Lin, `mei@sumi.example`) is seeded too.

## Features

- **Transparent 0–100 Stroke Fit Score** on every session, with the five
  factors shown in full and always summing to the score: script affinity 30
  (your favourite scripts; guests get a labelled neutral 15), level fit 25,
  session-length comfort 20 (duration vs your comfort minutes, scaled past
  it), instructor rating 15, seats open 10.
- **Atomic seat booking** — a conditional update claims the seat only while
  one remains, so two people racing for the last seat produce exactly one
  winner and one honest 409. Cancelling restores the seat; duplicates 409;
  instructors cannot book (403); cancelled sessions refuse bookings (409).
- **Booking pipeline** booked → prepared → in-session → completed, with
  role-guarded steps (instructor prepares and completes, the member confirms
  in-session), advanced by button or by swiping the card right.
- **Reviews** only after a booking (403 otherwise), one per member (409 on a
  second), rating 1–5 validated, and the instructor's average recomputed
  across every session they teach.
- **Instructor flow** to open sessions with validation (future start, seats
  1–60, duration 15–480 minutes); owner/admin session cancellation.
- **Command palette** (Ctrl/Cmd+K): searches live sessions and jumps to
  pages, arrow keys + Enter, Escape closes with focus return.
- **Radial menu**: the floating vermilion seal fans out Sessions / My seats /
  Dashboard / Palette, fully keyboard reachable.
- **Live ink wire** over Socket.io: new sessions, bookings, pipeline moves
  and cancellations appear as they happen.
- **Role-scoped dashboard** (command-centre panels): bookings by status,
  script and level, top stroke fits, seats open, booking value.
- Eight seeded sessions across Kaisho, Gyosho, Sosho, Sumi-e, Kana, Kanji,
  seal carving and brush lettering, dated relative to seed time so the
  calendar never goes stale.

## Design

Design DNA N=41: ink-and-washi Japanese minimal with vertical text and a
vermilion seal, layered with paper collage (tape corners, torn rotations,
hand-cut tiles); a bento grid of mixed-size washi tiles on the landing page
and command-centre panels on the dashboard; Syne + Manrope; command palette
and radial menu as the primary interactions; a split-panel open route
transition; snappy spring motion throughout. One `h1` per page, skip link,
visible focus, `prefers-reduced-motion` respected, responsive 320–1440 with
no horizontal overflow.

Honest note: each session's ink-stroke visual is schematic — the curve is
seeded by the session title, its sweep scales with the real duration and its
taper with the real seats open. It is drawn from session data, not recorded
from an actual brush.

## Tech

React + Vite client; Express + MongoDB/Mongoose API; Socket.io live updates;
JWT auth with member/host/admin roles; bcrypt password hashing.

© 2026 Akhand
