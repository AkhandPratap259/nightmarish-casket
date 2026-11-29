# AstroLog — Astronomy Observation Planner

An astronomy observation planner for amateur astronomers: a catalogue of celestial objects, observation-session planning, an observation logbook, telescope/equipment inventory, and a visibility engine.

## Standout feature — the visibility engine

Every catalogue object is scored **0–100 for a chosen date + latitude from real astronomy maths**: moon phase from the synodic cycle (new-moon epoch 2000-01-06 18:14 UTC, 29.530588853 days), magnitude, proximity to each object's best-viewing month, and latitude vs declination. Faint galaxies lose the most under a bright moon; bright planets barely suffer. The score comes with the moon's illumination, phase name and a plain-language reason.

That is paired with an **interactive SVG star chart** plotting the real catalogue by right ascension / declination — dot size by magnitude, colour by type — which animates when the data changes, and a monthly visibility bar chart on the Dashboard from real API data.

This is more advanced than a plain CRUD app: the visibility engine and moon-phase maths, conflict-free session scheduling (no duplicate target in a session, no planned session within 2 hours of another), a data-driven star chart, JWT roles (observer / admin), and a Socket.io live feed when a log is created.

## Features

- Celestial catalogue (26 seeded objects: planets, Messier objects, bright stars) with search, type/constellation filters, sort and pagination
- Visibility API: `GET /api/sky/visibility?date=YYYY-MM-DD&lat=28.6` and `GET /api/sky/moon?date=`
- Sessions: plan a night, add/remove targets (409 on duplicate target, 409 on overlapping planned session)
- Logbook: seeing / transparency / rating (1–5), notes, equipment used; live `log:created` Socket.io feed
- Equipment inventory: telescope, eyepiece, mount, filter, camera
- Dashboard stats: counts, logs this month, top observed objects, monthly visibility bars, moon tonight
- JWT auth with observer / admin roles; admin-only object creation

## Tech stack

- Backend: Node.js, Express, Mongoose, mongodb-memory-server (in-memory fallback), jsonwebtoken, bcryptjs, Socket.io
- Frontend: React + Vite, react-router-dom, Socket.io client, code-drawn SVG/canvas visuals only
- Design: Observatory space (deep navy, star fields, orbit lines) + Synthwave 80s accents; Space Grotesk + JetBrains Mono; magazine-spread + masonry MIXUP landing; scroll-scrubbed orbit drawing; text scramble; View Transitions morph; slow cinematic motion

## API overview

| Method | Route | Notes |
| --- | --- | --- |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Returns JWT |
| GET | /api/auth/me | Auth required |
| GET | /api/objects | Filters: search, type, constellation; sort, page, limit |
| GET | /api/objects/:id | One object |
| POST | /api/objects | Admin only |
| GET | /api/sky/visibility | `?date=&lat=` — scored objects |
| GET | /api/sky/moon | `?date=` — phase, illumination, age |
| GET | /api/dashboard/stats | Auth required |
| GET/POST/PUT/DELETE | /api/sessions | + POST/DELETE /:id/targets |
| GET/POST/PUT/DELETE | /api/logs | Owner or admin |
| GET/POST/PUT/DELETE | /api/equipment | Owner only |

## Run locally

```bash
# Backend (terminal 1)
cd server
npm install
npm run seed     # seeds 26 objects, demo user, demo sessions/logs/equipment
npm run dev      # http://localhost:5000 — health at /api/health

# Frontend (terminal 2)
cd client
npm install
npm run dev      # http://localhost:5173
```

The server uses an in-memory MongoDB when `MONGO_URI` is empty, so it runs with no database setup. The in-memory fallback forces the x64 binary on Windows ARM in code and gives it 60 seconds to start.

## Demo login

- Email: `demo@astrolog.example`
- Password: `AstroLog123!`
- Admin: `admin@astrolog.example` / `AstroLog123!`

## A note on database connection strings

`server/.env` ships with safe local-development defaults only (empty `MONGO_URI`, a dev-only `JWT_SECRET`). **A real MongoDB Atlas URI, if you want one, goes in your own local copy only and must never be committed to a public repository.**

© 2026 Akhand
