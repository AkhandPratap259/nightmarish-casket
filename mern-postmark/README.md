# Postmark — Postcard & Letter Exchange Club

Day 38 of the daily MERN series. Hosts open themed postcard exchanges with a
fixed number of slots; members claim a slot, write by hand, post the card, and
the host confirms delivery with a vermilion seal.

## Standout features

- **Transparent 0–100 Match Score** — five named factors (theme affinity 30,
  language 20, region 20, host rating 20, slots still open 10). Every factor
  shows its points and the reason; the factors always sum to the score.
  Signed-in members are scored against their own profile; guests see the
  neutral midpoint, labelled as such.
- **Atomic slot claim** — one conditional server update takes the slot, so two
  members racing for the last slot produce exactly one winner (201) and one
  clear 409. Cancelling a claim hands the slot back.
- **Postal pipeline** — claimed → written → posted → delivered, advanced by
  button or swipe; the sender writes and posts, the host confirms delivery.
- **Reviews that recompute the host rating**, which feeds back into the score.
- **Socket.io postal wire** — new exchanges, claims and pipeline moves appear
  live in the header strip.

## Roles & demo logins

Password for all demo accounts: `demo1234`

| Role | Email | Can do |
| --- | --- | --- |
| Member | `member@postmark.example` | Claim slots, advance own cards, review |
| Host | `host@postmark.example` | Open/cancel exchanges, confirm delivery |
| Admin | `admin@postmark.example` | Everything |

## Run locally

```bash
cd server && npm install && npm run dev   # API on http://localhost:5000
cd client && npm install && npm run dev   # UI on http://localhost:5173
```

No MongoDB setup needed for a first run: with `MONGO_URI` empty the server
falls back to an in-memory MongoDB and seeds demo data. On Windows ARM
laptops the in-memory binary is forced to x64 with a 60-second launch guard.
`server/.env` ships with dev defaults only — set a real `MONGO_URI` and a
private `JWT_SECRET` before deploying (production refuses to start without
them).

## Design (Day 38 draw)

- Themes: A7 Paper collage (colour/mood) × A17 Ink and washi (surface/texture)
- Layout: B2 Split screen with one sticky half, accent B9 Story mode slides
- Fonts: C1 Fraunces + Inter
- Interactions: D18 Mouse-follow stamp trail, D4 Scroll-pinned storytelling
- Transition: E9 Ink bleed · Motion: F4 Mechanical stepped

Torn-edge paper cards with tape strips, a vermilion hanko seal, vertical
Japanese accents, hard offset shadows, and stepped (never smooth) motion.
Reduced-motion, keyboard focus, Escape/backdrop modal close with focus return,
and a 320px-safe layout are built in.

## API sketch

- `POST /api/auth/register|login`, `GET /api/auth/me`
- `GET /api/exchanges?theme=&region=&language=&maxPostage=&minSlots=&sort=score|postage|closing`
- `GET /api/exchanges/:id`, `POST /api/exchanges` (host), `PATCH /api/exchanges/:id/cancel` (host)
- `POST /api/claims` (member, atomic), `GET /api/claims`,
  `PATCH /api/claims/:id/advance`, `PATCH /api/claims/:id/cancel`
- `POST /api/reviews`, `GET /api/reviews/exchange/:id`
- `GET /api/dashboard/analytics`, `GET /api/health`

© 2026 Akhand
