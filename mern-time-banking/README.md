# HourHive — Community Time-Banking Platform

A MERN app for a neighbourhood time bank: members swap skills by the hour
instead of money. Offer a skill, answer a request, and pay in time — one
hour of help earns one credit, which you spend when you need a hand.

## What it does

- **Offers & requests** — members post skills they can give (12 categories:
  Gardening, Tutoring, Cooking, Repairs, Coding, Music, Language, Crafts,
  Fitness, Writing, Childcare, Errands) or help they need, with hours,
  urgency, location type and neighbourhood. Search and filter on both.
- **Time-credit ledger** — every member starts with 3 welcome credits.
  Every earn, spend, hold and release is written to a ledger with a running
  balance, and the dashboard draws the balance history as a chart.
- **Exchange engine with escrow** — book an offer or answer a request to
  open an exchange (`proposed` → `confirmed` → `completed` / `cancelled`).
  Confirming holds the requester's credits in escrow through an atomic
  conditional update, so two confirms can never spend the same credits.
  Completing moves the held hours to the helper and spends down the offer
  or request; cancelling returns the hold in full.
- **Transparent match engine** — for any request, every open offer is
  scored 0–100 with the per-factor working shown (same category 40,
  shared keywords 20, provider rating 15, location fit 10, hours fit 10,
  recency 5). The reverse view scores requests against an offer.
- **Reviews** — after a completed exchange, either party can rate the other
  once; the reviewee's average is recomputed from all their reviews.
- **Community dashboard** — live counts (members, open offers, hours
  exchanged, credits in circulation), top skills by live offers, recent
  completed exchanges, and a particle field where each orb is a member
  sized by their credit balance.
- **Hive desk** — coordinators and admins see every member's balance and
  held credits, plus live counts and recent exchanges.
- **Live updates** — new offers, requests and exchange changes broadcast
  over Socket.io; pages refresh themselves.

## Standout feature

The **escrowed time-credit exchange engine**: credits are not just a
number on a profile — confirming an exchange atomically holds them,
completing settles them to the helper, and cancelling returns them, all
recorded in an auditable ledger with running balances. Around it, the
match engine explains every score factor by factor, and the landing page
turns the live member list into a pointer-reactive particle field.

## Tech stack

- **Backend:** Node.js, Express, Mongoose, Socket.io, JWT auth
  (bcryptjs password hashing), mongodb-memory-server in-memory fallback
- **Frontend:** React 18 + Vite, React Router, plain CSS design system
- **Database:** MongoDB (in-memory by default; set `MONGO_URI` for Atlas)

## Design

Y2K chrome over aurora glass — metallic chrome bubbles and hot-pink /
electric-blue accents on soft moving aurora gradients, Syne display type
with Manrope body, an asymmetric 12-column editorial hero, a magazine
spread of featured offers, a pointer-reactive particle field of hive
members, a scroll-scrubbed "how it works" path, and circular-reveal route
transitions with snappy-spring motion throughout.

## Demo accounts

Password for all three is `HourHive123!`

| Role | Email |
| --- | --- |
| Member | demo@hourhive.example |
| Coordinator | coordinator@hourhive.example |
| Admin | admin@hourhive.example |

The demo member (Riya Patel) starts with 3 spendable credits and 2 held
in escrow for a confirmed batch-cooking exchange — open the dashboard to
see the hold, the ledger and the balance chart.

## API overview

| Method & path | What it does |
| --- | --- |
| `GET /api/health` | Service health |
| `POST /api/auth/register` | Register (member, 3 welcome credits + ledger entry) |
| `POST /api/auth/login` | Sign in, returns JWT |
| `GET /api/auth/me` | Current user |
| `GET /api/offers` | List offers (`q`, `category`, `locationType`, `status`) |
| `POST /api/offers` | Create an offer (signed in) |
| `PATCH /api/offers/:id` | Edit own offer / coordinator edit |
| `GET /api/requests` | List requests (`q`, `category`, `urgency`, `status`) |
| `POST /api/requests` | Create a request (signed in) |
| `POST /api/exchanges` | Book an offer or answer a request |
| `GET /api/exchanges/mine` | My exchanges |
| `POST /api/exchanges/:id/confirm` | Provider confirms — escrows the hours |
| `POST /api/exchanges/:id/complete` | Either party completes — credits move |
| `POST /api/exchanges/:id/cancel` | Either party cancels — escrow released |
| `GET /api/matches/request/:id` | Ranked offers for a request, with factors |
| `GET /api/matches/offer/:id` | Ranked requests for an offer, with factors |
| `GET /api/ledger/me` | My ledger entries + balance series |
| `POST /api/reviews` | Review a completed exchange (once per reviewer) |
| `GET /api/dashboard/community` | Public community stats + member field |
| `GET /api/dashboard/me` | My counts |
| `GET /api/dashboard/admin` | Coordinator/admin overview |

## Run it locally

```bash
# Terminal 1 — API (port 5000)
cd server
npm install
npm run dev

# Terminal 2 — frontend (port 5173)
cd client
npm install
npm run dev
```

Open http://localhost:5173 and sign in with a demo account above.

`server/.env` ships with local-development defaults only (empty
`MONGO_URI` = in-memory database, dev-only `JWT_SECRET`). A real Atlas
connection string, if you want one, goes in your own local copy of that
file only and must never be committed. On Windows on ARM, the in-memory
database forces the x64 mongod binary in code and allows 60 seconds to
start; `MONGOMS_ARCH=x64` is also set in `.env` for the same reason and
can be removed on a non-ARM machine.
