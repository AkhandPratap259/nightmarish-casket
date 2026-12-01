# Airwave — Community Radio Station Manager

A MERN app for running a community radio station: weekly show scheduling with
server-side slot-conflict detection, a live on-air engine that reads the real
clock, a listener request line where votes reorder the queue, and an episode
archive with a manager dashboard.

## What it does

- **Stations** — managers launch community stations (call sign, frequency,
  city, format, dial colour).
- **Weekly schedule** — managers and presenters claim recurring weekly slots.
  The server refuses any overlapping slot with a 409 that names the show
  already holding it, including overnight shows that cross midnight.
- **Live on-air engine** — `GET /api/onair/station/:id` works out what is
  broadcasting now, what is next and how many minutes are left, from the
  weekly schedule and the real clock. The landing page and the station page
  draw a 24-hour radial programme dial from the same data, with a needle at
  the current time.
- **Request line** — any signed-in listener can request a song; the same
  title + artist on a station within 24 hours is refused as a duplicate.
  Listeners vote once per request and the queue reorders by votes, then age.
  Presenters mark songs played or declined, live over Socket.io.
- **Episode archive** — presenters log what actually went out after a show
  airs (date, duration, notes, songs played, listener count).
- **Dashboard** — hours on air per presenter, requests by hour, request
  genre mix and recent episodes, all computed from live data.

## Standout feature

The **live on-air engine + 24-hour radial dial**: the dial is not decoration —
it is drawn from the station's real weekly schedule, the on-air segment glows,
and the needle sits at the real time. Around it, the slot-conflict engine
handles overnight wrap-around, and the request queue reorders itself by votes.

## Tech stack

- **Backend:** Node.js, Express, Mongoose, Socket.io, JWT auth
  (bcryptjs password hashing), mongodb-memory-server in-memory fallback
- **Frontend:** React 18 + Vite, React Router, plain CSS design system
- **Database:** MongoDB (in-memory by default; set `MONGO_URI` for Atlas)

## Demo accounts

Password for all three is `Airwave123!`

| Role | Email |
| --- | --- |
| Manager | manager@airwave.example |
| Presenter | presenter@airwave.example |
| Listener | listener@airwave.example |

Seeded data: two stations (Radio Azamgarh 98.4 FM, Riverbend FM 91.2 FM),
a weekly schedule of 10 shows, 5 requests and one logged episode.

## Run it locally

```bash
cd server && npm install && npm run dev
# in a second terminal:
cd client && npm install && npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:5000
(`GET /api/health`).

`server/.env` ships with safe local-development defaults only (port,
empty `MONGO_URI` for the in-memory fallback, a dev-only JWT secret, and
`MONGOMS_ARCH=x64`). A real Atlas connection string, if you want one, goes
in your own local copy of `.env` only and must never be committed. The
in-memory MongoDB binary is forced to x64 in server code with a 60-second
launch timeout, so it starts on Windows on ARM machines too.

## API overview

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET | /api/health | Service status |
| POST | /api/auth/register | Create account (listener / presenter) |
| POST | /api/auth/login | Sign in, returns JWT |
| GET | /api/auth/me | Current account |
| GET | /api/stations | List stations with weekly show counts |
| POST | /api/stations | Launch a station (manager) |
| GET | /api/shows/station/:id | Weekly schedule grouped by weekday |
| POST | /api/shows | Schedule a show — 409 on a slot clash |
| PATCH / DELETE | /api/shows/:id | Change or remove a show |
| GET | /api/requests/station/:id | Request queue (votes desc, then age) |
| POST | /api/requests | Request a song — 409 on a 24h duplicate |
| POST | /api/requests/:id/vote | Toggle your vote |
| PATCH | /api/requests/:id | Mark played / declined (presenter, manager) |
| GET | /api/episodes/station/:id | Episode archive |
| POST | /api/episodes | Log an episode (presenter, manager) |
| GET | /api/onair/all | What is on air at every station |
| GET | /api/onair/station/:id | Now / next for one station |
| GET | /api/dashboard/station/:id | Manager analytics (presenter, manager) |

## Design

Terminal noir meets newsprint tabloid: phosphor-green console surfaces,
scanlines and a live ticker, with halftone-dot paper panels for the programme
listings. DM Serif Display headlines with DM Sans body. The shows travel on
a horizontal scroll rail; the schedule lives on a radial 24-hour dial.
Programme chips trail the pointer across the hero, and a scroll-pinned
story walks through a day on air. Route changes dissolve with a blur.
Motion is precise and minimal throughout, and reduced-motion is honoured.
