# Shiori — Library Management System

A complete MERN library system with a real lending engine: 14-day loans with a
grace window and automatic fines, a reservation queue that promotes the next
reader with a 48-hour pickup window, availability forecasting from live loan
data, and reading-challenge seals stamped in vermilion.

## What it does

- **Catalogue** — 12 public-domain classics with live availability, search,
  genre filter and sorting. Every book cover is drawn in code (SVG motifs,
  vertical title, vermilion seal) — no stock imagery.
- **Loan lifecycle engine** — borrow for 14 days, up to 3 books at once.
  Borrowing is blocked while a book is overdue. Due dates, grace days and
  fines are computed server-side from real dates, never from a client flag.
- **Fines** — 2-day grace window, then ₹5 a day, capped at ₹500 per loan.
  The fine stops growing the moment the book is returned.
- **Reservation queue** — when every copy is out, join the queue. On return,
  the next reader is promoted automatically and gets a 48-hour pickup window;
  if it expires, the queue moves to the next person. Pickup converts the
  reservation into a loan.
- **Availability forecast** — each book shows copies on the shelf, queue
  length and the earliest expected return date, computed from live loans.
- **Reading-challenge seals** — four hanko seals (First Page, Five Volumes,
  Genre Traveller, Promise Keeper) awarded by the server when the milestone
  is genuinely earned.
- **Member shelf** — live counts, active and overdue loans with fine
  previews, reservations, seal shelf, and a borrowing timeline.
- **Librarian's desk** — overdue list, returns due today, reservation
  queues, recent loans, and catalogue management (add / remove titles).
- **Design** — Ink and washi meets paper collage: washi paper grain, torn
  edges, tape strips, vertical Japanese text, gooey ink blobs that follow
  the pointer, a scroll-velocity marquee of real catalogue titles, a
  timeline spine, and a split-screen book detail with a sticky cover half.

## Tech stack

- **Backend:** Node.js, Express, Mongoose, JWT auth (member / librarian roles)
- **Database:** MongoDB — real Atlas URI if `MONGO_URI` is set, otherwise an
  in-memory MongoDB for local development
- **Frontend:** React 18, Vite, React Router 6
- **Fonts:** Bricolage Grotesque + IBM Plex Sans, bundled locally

## How to run locally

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

Open http://localhost:5173.

A ready `server/.env` with safe local-development defaults is included, so
the API starts without any setup. A real MongoDB Atlas connection string, if
you want one, goes in your own local copy of `.env` only and must never be
committed to a public repository.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Member | member@shiori.example | Shiori123! |
| Librarian | librarian@shiori.example | Shiori123! |
| Member | reader@shiori.example | Shiori123! |

The member account starts with one active loan, two on-time returns, one
earned seal and a queued reservation for *The Time Machine* (its only copy
is on loan to the demo reader), so the queue and forecast are visible
immediately.

## API overview

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET | `/api/health` | Service status |
| POST | `/api/auth/register` | Create a member account |
| POST | `/api/auth/login` | Sign in, returns a JWT |
| GET | `/api/auth/me` | Current account |
| GET | `/api/books` | Catalogue (search, genre, availability, sort, pagination) |
| GET | `/api/books/:id` | Book with copies, forecast, queue and my reservation |
| POST | `/api/books` | Add a title (librarian) |
| DELETE | `/api/books/:id` | Remove a title (librarian; blocked while copies are on loan) |
| POST | `/api/loans` | Borrow an available copy |
| POST | `/api/loans/:id/return` | Return a copy; computes the fine and promotes the queue |
| GET | `/api/loans/mine` | My loans with server-computed status and fine |
| GET | `/api/loans` | All loans (librarian) |
| POST | `/api/reservations` | Join a book's queue |
| POST | `/api/reservations/:id/pickup` | Collect a ready reservation as a loan |
| DELETE | `/api/reservations/:id` | Leave the queue |
| GET | `/api/reservations/mine` | My reservations with queue position |
| GET | `/api/seals/mine` | Seal definitions with earned state |
| GET | `/api/dashboard/member` | Member stats, loans, reservations and timeline |
| GET | `/api/dashboard/admin` | Librarian overview |

## Lending rules

- Loan period: 14 days · grace: 2 days · fine: ₹5/day after grace, capped at ₹500
- Max 3 active loans per member · no new loans while one is overdue
- Pickup window for a ready reservation: 48 hours, then the queue moves on
- Seals: First Page (first borrow), Five Volumes (five returns),
  Genre Traveller (three genres in 30 days), Promise Keeper (three on-time returns)

© 2026 Akhand
