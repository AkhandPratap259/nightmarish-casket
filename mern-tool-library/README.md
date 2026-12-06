# ToolShed — Community Tool Library & Repair Café

A MERN tool library where neighbours lend tools instead of buying them, and
the Repair Café fixes what would otherwise be thrown away. Borrow the drill,
fix the chair, return the favour.

## What it does

- **Magazine-spread landing** — an oversized display headline overlapping a
  blueprint spec panel with a code-drawn dimension-line drill, a text-scramble
  spec line with the live tool count, and a horizontal scroll-snap rail of
  featured tools.
- **The shelves** — search and filter 10 seeded tools, tap Add to tray to
  shortlist, or switch to the **shed plan**: a static blueprint floor plan
  with the tools placed in their zones, dimension lines and a legend.
- **Shared-element morph** — clicking a tool card morphs it into the tool
  detail page via the View Transitions API, with plain navigation as the
  fallback when the API is absent.
- **Atomic borrow approval** — request dates and overlapping bookings are
  refused with a 409 that names the clashing loan. Approving a loan flips
  the tool available → borrowed in one atomic update, so two concurrent
  approves for the same tool have exactly one winner (race-tested).
- **Transparent trust score** — every member carries a 0–100 score with the
  factor-by-factor breakdown shown: on-time returns (35), condition care
  (25), lending generosity (20), repairs completed (10), cancellations
  (penalty). Late returns cost ₹2 a day and move the score.
- **Repair Café** — book a repair and get a suggested repairer with a
  match score explained factor by factor (skill 50, workload 30, trust 20).
  Repairers claim jobs and mark them fixed or honestly unfixable.
- **Shed desk** — blueprint spec panels with live figures (tools, loans out,
  overdue, fines, repairs), tools by category, a trust leaderboard and
  recent loans — all computed from live data.
- **Roles** — member (borrow, book repairs), lender (list tools, approve
  loans), repairer (claim and complete repairs), admin.
- **Live feed** — Socket.io announcements for new tools, approvals,
  returns and completed repairs, shown as a mono spec strip.

## Standout feature

The atomic borrow. A loan is not a form that hopes for the best: dates are
checked against every active loan, and approval is a single atomic claim on
the tool. Two people racing for the same drill cannot both win — the loser
gets a clear 409. Combined with the transparent trust score, lenders can
see exactly why a borrower is trusted before they say yes.

## Tech stack

- **Backend:** Express, Mongoose, JWT auth, Socket.io, mongodb-memory-server
  (in-memory fallback with a real Atlas URI option)
- **Frontend:** React + Vite, react-router-dom, View Transitions API
  shared-element morphs, text-scramble spec readouts, static SVG blueprint
  shed plan, SVG trust dial

## Run it locally

```bash
cd server
npm install
npm run dev           # API on http://localhost:5000

cd ../client
npm install
npm run dev           # app on http://localhost:5173
```

The server ships with a ready `server/.env` containing only safe local
development defaults (port, an empty `MONGO_URI` for the in-memory
fallback, a dev-only JWT secret, `CLIENT_URL`, and `MONGOMS_ARCH=x64`).
With `MONGO_URI` empty the API uses an in-memory MongoDB, so no database
setup is needed. If you want a real database, put your own MongoDB Atlas
connection string in **your own local copy** of `server/.env` only — never
commit a real connection string, password or API key.

On Windows on ARM the server also forces the x64 MongoDB binary in code
and gives the in-memory instance 60 seconds to start, so the first run
works without extra setup. The `MONGOMS_ARCH=x64` line in `.env` can be
removed on a non-ARM machine.

## Demo accounts

Password for all four: `ToolShed123!`

| Role | Email |
| --- | --- |
| Member | member@toolshed.example |
| Lender | lender@toolshed.example |
| Repairer | repairer@toolshed.example |
| Admin | admin@toolshed.example |

## API overview

| Route | What it does |
| --- | --- |
| `GET /api/health` | Service status |
| `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | Auth |
| `GET /api/tools?category=&q=&status=` · `GET /api/tools/:id` | Tools, with owner trust and active loans |
| `POST /api/tools` · `PATCH /api/tools/:id` | List / edit a tool (lender or owner) |
| `GET /api/loans?scope=mine\|lending` · `GET /api/loans/:id` | Loans |
| `POST /api/loans` | Request dates (overlap → 409 naming the clash) |
| `PATCH /api/loans/:id/approve` | Atomic approve (lender; race-safe) |
| `PATCH /api/loans/:id/return` | Return with condition; late days and ₹2/day fine computed |
| `PATCH /api/loans/:id/cancel` | Cancel a requested/approved loan |
| `GET /api/repairs` · `POST /api/repairs` | Repair queue; booking returns a suggested repairer + match |
| `PATCH /api/repairs/:id/claim` · `PATCH /api/repairs/:id/complete` | Repairer workflow |
| `GET /api/dashboard/analytics` | Live figures, category bars, trust leaderboard |

## Design

A12 Blueprint technical over A5 Swiss grid: deep navy background with a
grid-paper wash, cyan spec lines, white spec text, red accent, dimension
lines and numbered spec labels, Rubik Mono One display type with Rubik
body. Magazine-spread landing meets a horizontal scroll rail (MIXUP),
shared-element morphs on route changes, text-scramble spec readouts,
precise minimal motion (120–200ms, ease-out, transform/opacity only).

© 2026 Akhand
