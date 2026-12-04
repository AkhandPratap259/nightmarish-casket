# GigDeck — Live Music Gig Booking Platform

GigDeck is a MERN platform where venues post live-music gig slots and musicians
browse them as a swipeable card deck. Swipe right to apply with a setlist, left
to pass. Venues accept one act per gig — atomically — and the booking, the match
score and the setlist fit-check are all transparent.

## Features

- **Roles with JWT auth:** musician, venue, fan, admin.
- **Venue gig slots:** date, start/end time, genre, fee offered (₹), capacity,
  city and stage.
- **Swipeable gig deck:** drag a card right to apply, left to pass; keyboard
  buttons cover the same actions. Long-press or right-click opens a radial
  menu (Apply, Save, Details, Follow venue).
- **Setlist builder:** add songs, drag to reorder, total set time auto-computed
  with a fit check against the slot length and an overrun warning.
- **Atomic booking:** accepting an application uses a `findOneAndUpdate`
  status guard on the gig, so exactly one musician can be booked per gig;
  accepting auto-rejects the other pending applications. Cancelling an
  accepted booking reopens the gig.
- **Transparent match score (0–100):** genre fit, fee fit, capacity fit and
  musician rating, each shown separately with its weight.
- **Fans:** follow musicians and venues; a Followed feed shows their upcoming gigs.
- **Tonight board:** today's gigs in start-time order, tomorrow's line-up, and a
  weekly gig-density chart drawn from real gig data.
- **Live updates:** Socket.io broadcasts new gigs and application status changes.
- **Command palette:** press Ctrl/⌘K anywhere to jump to a gig, act, venue or
  page, or to post a gig.
- **Demo data:** 4 venues, 6 musicians, 10 gigs across Indian cities and
  genres, applications in mixed states, and follows — seeded on first start.

## Standout feature

The booking flow is race-safe end to end: the deck swipe, the setlist fit-check
and the atomic accept guard work together so a venue can never double-book a
slot, even when two accepts arrive at the same moment. The match score is fully
explained factor by factor instead of being a black box.

## Tech stack

- **Backend:** Node.js, Express, Mongoose, Socket.io, JWT (jsonwebtoken),
  bcryptjs, mongodb-memory-server (in-memory fallback when no `MONGO_URI` is set)
- **Frontend:** React 18 + Vite, react-router-dom, socket.io-client
- **Design:** Broadcast-sport × clay-3D visual system (Fraunces + Inter),
  command palette, radial menu, split-panel route transitions, playful-bounce motion

## Run it locally

```bash
# 1. Backend
cd server
npm install
npm start          # API on http://localhost:5000

# 2. Frontend (in a second terminal)
cd client
npm install
npm run dev        # App on http://localhost:5173
```

The server uses an in-memory MongoDB when `MONGO_URI` is empty, so it runs
with no database setup. `server/.env` already contains safe local-development
defaults (port 5000, empty `MONGO_URI`, a dev-only JWT secret, and
`MONGOMS_ARCH=x64` so the in-memory download works on Windows on ARM).
A real MongoDB Atlas connection string, if you want one, goes in your own
local copy of `server/.env` only and must never be committed.

On Windows on ARM the server also forces the x64 mongod binary in code and
gives it 60 seconds to start, independent of `.env`.

## Demo accounts

Password for all demo accounts is `GigDeck123!`

| Role     | Email                    |
| -------- | ------------------------ |
| Musician | `demo@gigdeck.example`   |
| Venue    | `venue@gigdeck.example`  |
| Fan      | `fan@gigdeck.example`    |
| Admin    | `admin@gigdeck.example`  |

## API overview

| Method | Endpoint | Notes |
| ------ | -------- | ----- |
| GET | `/api/health` | Service status |
| POST | `/api/auth/register` | Roles: musician, venue, fan |
| POST | `/api/auth/login` | Returns JWT + user |
| GET | `/api/auth/me` | Signed-in user (auth) |
| GET | `/api/auth/musicians` | Public musician directory |
| GET | `/api/gigs` | Filters: genre, city, status, date, venue |
| GET | `/api/gigs/:id` | Gig detail with venue + booked act |
| POST | `/api/gigs` | Venue/admin posts a slot |
| POST | `/api/gigs/:id/cancel` | Venue/admin cancels (frees the booking) |
| POST | `/api/gigs/:id/reopen` | Venue/admin reopens a cancelled gig |
| GET/POST | `/api/gigs/mine/venues` | The venue's rooms |
| POST | `/api/applications/gigs/:gigId/apply` | Musician applies (one per gig) |
| GET | `/api/applications/gigs/:gigId` | Applications for a gig (venue owner) |
| GET | `/api/applications/mine` | The musician's applications |
| POST | `/api/applications/:id/accept` | Atomic accept (venue) |
| POST | `/api/applications/:id/reject` | Venue rejects |
| POST | `/api/applications/:id/cancel` | Cancel booking (reopens gig) / withdraw |
| PATCH | `/api/applications/:id/setlist` | Musician updates their setlist |
| GET | `/api/matches/gigs/:gigId` | Ranked musicians for a gig (venue) |
| GET | `/api/matches/gigs/:gigId/me` | The musician's own score |
| GET | `/api/dashboard/tonight` | Today's + tomorrow's gigs |
| GET | `/api/dashboard/density` | 7-day gig counts |
| GET | `/api/dashboard/followed` | Gigs from followed acts/venues (auth) |
| GET | `/api/dashboard/admin` | Platform counts (admin) |
| GET/POST/DELETE | `/api/follows` | Follow musicians and venues |

## Design

Broadcast sport meets clay 3D: diagonal scoreboard stripes, score-bug match
displays, chunky rounded clay cards with layered shadows, Fraunces display type
with Inter body, a command palette (Ctrl/⌘K), a radial quick-action menu, a
split-panel route transition and playful-bounce motion throughout. The signature
moment is the gig deck — a broadcast score-bug card stack where swiping right
fires a "BOOKED" stamp and opens the setlist builder, with the match score
ticking like a scoreboard.
