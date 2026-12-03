# Kindred — Community Volunteering Platform

Kindred matches neighbours with real volunteering shifts — park restorations,
community kitchens, reading rooms, shelter walks and health camps. Volunteers
sign up for shifts, organisers keep every shift staffed, and every hour is
verified by an organiser after attendance — so the impact the app shows is
the impact that actually happened.

## Standout features

- **Shift coverage engine** — every shift shows live seat coverage and which
  required skills are still uncovered. A shift under half full, or missing a
  required skill, is flagged **at risk** on the organiser desk before the day.
- **Transparent match scoring** — each shift is scored 0–100 for the signed-in
  volunteer with a named factor for every point (skills 40 · availability 25 ·
  nearby 15 · reliability 20). Organisers can also rank best-fit volunteers
  for any shift.
- **Race-safe sign-ups with waitlist auto-promotion** — capacity is enforced
  at write time, overlapping confirmed shifts are refused (409), a full shift
  puts you on the waitlist, and cancelling a confirmed seat automatically
  promotes the first waitlisted volunteer into it.
- **Verified-hours ledger** — organisers mark attendance when a shift
  completes; attended volunteers are credited exactly the shift's hours.
  Hours are earned, never self-reported, and drive the impact dashboard,
  badges and the community tree.
- **Live updates** — shift sign-ups, cancellations and completions broadcast
  over Socket.io, so coverage numbers move without a refresh.

## Tech stack

- **Backend:** Node.js, Express, Mongoose, JWT auth (volunteer / organiser /
  admin roles), Socket.io, mongodb-memory-server for the zero-setup fallback.
- **Frontend:** React 18 + Vite, React Router, Socket.io client, hand-rolled
  CSS design system (no component library).
- **Design:** Organic nature × Editorial ivory and ink — earth tones, paper
  grain, hairline rules, Cormorant Garamond + Outfit; Kanban lanes meet a
  bento grid; 3D tilt cards, FLIP-animated filtering, slide-stack route
  transitions, slow cinematic motion.

## How to run it locally

```bash
# 1. Start the API (port 5000)
cd server
npm install
npm run dev

# 2. In a second terminal, start the frontend (port 5173)
cd client
npm install
npm run dev
```

Open http://localhost:5173. The API seeds itself with sample data on first
start (6 opportunities, 11 upcoming shifts, 4 completed shifts — 3 with
verified hours and 1 with a no-show, so every seeded total matches its ledger).

### Demo accounts (password for all: `Kindred123!`)

| Account | Email | Role |
| --- | --- | --- |
| Arjun Verma (volunteer) | `demo@kindred.example` | volunteer |
| Meera Nair (organiser) | `organiser@kindred.example` | organiser |
| Kindred Admin | `admin@kindred.example` | admin |

## API overview

| Method & path | What it does |
| --- | --- |
| `GET /api/health` | Service health check |
| `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | Auth; register as volunteer or organiser |
| `GET /api/opportunities` | List with `cause`, `search`, `sort` (soonest / most-needed / newest) |
| `GET /api/opportunities/:id` | Opportunity with shifts and live coverage |
| `POST /api/opportunities` | Create (organiser/admin) |
| `GET /api/shifts?opportunity=` | Shifts with coverage |
| `POST /api/shifts` | Create a shift (organiser of that opportunity) |
| `POST /api/shifts/:id/signup` | Sign up — confirmed, or waitlisted when full; 409 on overlap |
| `POST /api/shifts/:id/cancel-signup` | Cancel; auto-promotes the first waitlisted volunteer |
| `POST /api/shifts/:id/complete` | Organiser marks attendance; credits verified hours |
| `POST /api/shifts/:id/cancel` | Organiser cancels the shift and releases all sign-ups |
| `GET /api/signups/mine` | My sign-ups for the Kanban board |
| `GET /api/matches/me` | My shifts scored 0–100 with per-factor breakdown |
| `GET /api/matches/shift/:id` | Best-fit volunteers for a shift (organiser) |
| `GET /api/impact/community` | Community totals and hours by cause (public) |
| `GET /api/impact/me` | My hours by cause, 6-month trend, badges, ledger |
| `POST /api/reviews` | Review someone you shared an attended shift with |
| `GET /api/dashboard/community` · `/me` · `/organiser` | Dashboards, incl. the at-risk shift list |

## Environment

`server/.env` ships with safe local-development defaults only (port, an empty
`MONGO_URI` for the in-memory fallback, a dev-only JWT secret, `CLIENT_URL`,
and `MONGOMS_ARCH=x64`). A real MongoDB Atlas connection string, if you want
one, goes in your own local copy of `.env` only and must **never be committed**.
On Windows on ARM the server also forces the x64 mongod binary in code and
gives the in-memory instance 60 seconds to start, so the `.env` file alone is
not the only fix.

## Notes

- All sample people, opportunities and shifts are illustrative seed data for
  trying the app — no real organisations, donations or payments are involved.
- The project was built as a portfolio piece; hours, scores and badges are
  computed live from the seeded data, never hard-coded.

© 2026 Akhand
