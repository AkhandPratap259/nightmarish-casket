# PawHaven — Pet Adoption & Foster Care Platform

A MERN platform where animal shelters list pets for adoption and foster care, and adopters find their match. Shelters manage a multi-stage adoption pipeline; adopters take a lifestyle quiz and get a match score for every pet, explained factor by factor.

## Standout features

- **Compatibility match-score engine** — a 9-question lifestyle quiz (home type, activity level, experience, hours away, other pets, children, size/age/species preference) produces a weighted 0–100 score for every pet, with a per-factor breakdown (size 20, age 15, activity 20, experience 15, home 10, other pets 10, children 10). Scores recompute on every request, so they always reflect the latest quiz answers and pet profiles.
- **Multi-stage adoption pipeline with atomic transitions + audit trail** — applications move `submitted → screening → meet & greet → home check → approved → adopted` (plus `rejected` / `withdrawn` with reasons). Illegal jumps are rejected server-side, only one active application per adopter + pet is allowed (enforced by a unique partial index, so it is race-safe), and every transition is appended to an audit log.
- **Foster care requests** — date-windowed foster stays with shelter approval, kept separate from adoption. Overlapping approved stays for the same pet are blocked.
- **Shelter dashboard analytics** — adoption rate, average days to adoption and capacity by species, drawn as a live chart from real API data.
- Favourites, search and filters (species, size, age, temperament, good with kids/cats/dogs), and pet profiles with medical and vaccination status.

## Tech stack

- **Backend:** Express + Mongoose, JWT auth (roles: adopter, shelter, admin), in-memory MongoDB fallback via `mongodb-memory-server`
- **Frontend:** React 18 + Vite + React Router (no extra heavy dependencies)
- **Design:** dark luxury (black, gold hairlines, high-contrast serif) with pastel dopamine pill accents; Rubik Mono One + Rubik

## Design

Design DNA: primary theme **Dark luxury** + secondary **Pastel dopamine** (pill badges and small accents on the dark base); primary layout **Masonry waterfall** + accent **Collage of overlapping tilted layers**; fonts **Rubik Mono One + Rubik**; primary interaction **CSS 3D carousel/cube** + secondary **Cursor spotlight / lens reveal**; transition **Curtain wipe**; motion **Mechanical stepped** (stepped easings, tick-like snaps). Signature moment: "Featured pets rotate on a gold-rimmed 3D carousel under a cursor spotlight, and the match engine explains every score factor by factor."

## API overview

| Route | Description |
| --- | --- |
| `GET /api/health` | Service status |
| `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | JWT auth |
| `GET /api/pets` · `GET /api/pets/:id` | Public list/detail with filters |
| `POST /api/pets` · `PUT /api/pets/:id` · `DELETE /api/pets/:id` | Shelter-only listing management |
| `POST /api/match/quiz` · `GET /api/match/scored` | Lifestyle quiz + scored pets with breakdown |
| `GET /api/applications` · `POST /api/applications` · `POST /api/applications/:id/transition` | Adoption pipeline + audit trail |
| `GET /api/foster` · `POST /api/foster` · `POST /api/foster/:id/decision` · `POST /api/foster/:id/complete` | Foster requests |
| `GET /api/favourites` · `POST /api/favourites/:petId` · `DELETE /api/favourites/:petId` | Favourites |
| `GET /api/shelters` · `GET /api/shelters/:id/analytics` | Shelters + dashboard analytics |

## Run locally

```bash
# 1. API (port 5000)
cd server
npm install
npm start

# 2. Frontend (port 5173) — in a second terminal
cd client
npm install
npm run dev
```

Open http://localhost:5173. The API seeds itself on first start (2 shelters, 10 pets, demo accounts) when no users exist yet. On Windows on ARM the in-memory MongoDB binary is forced to x64 in server code and given 60 seconds to start; `MONGOMS_ARCH=x64` is also set in `server/.env`.

## Demo accounts (seed data)

| Role | Email | Password |
| --- | --- | --- |
| Adopter | demo-adopter@pawhaven.example | PawHaven123! |
| Shelter staff | demo-shelter@pawhaven.example | PawHaven123! |
| Admin | demo-admin@pawhaven.example | PawHaven123! |

All shelters, pets and accounts in the seed are illustrative sample data for local development — not real organisations or real animals.

## Environment

`server/.env` ships with safe local-development defaults only (`PORT`, empty `MONGO_URI` for the in-memory fallback, a dev-only `JWT_SECRET`, `CLIENT_URL`, `MONGOMS_ARCH=x64`). **A real MongoDB Atlas connection string goes in your own local copy only and must never be committed.** If you set `MONGO_URI` to a real Atlas URI, the server uses it instead of the in-memory database. See `server/.env.example` for the documented template.

© 2026 Akhand
