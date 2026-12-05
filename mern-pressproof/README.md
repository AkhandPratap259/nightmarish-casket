# PressProof — Community Newsroom & Fact-Check Desk

A MERN newsroom where citizens tip stories, reporters verify them in the
open, and every published story shows its evidence and its credibility
score. Nothing is published until it is proved.

## What it does

- **Front page** — a tabloid front page of published stories, a generative
  halftone wire map whose dot density is the live story count per topic,
  a live terminal-style wire feed (Socket.io), and desk figures computed
  from live data.
- **Verification pipeline** — tips move `received → triaging → verifying →
  verified → published`, with `debunked` as a public terminal state.
  Moves are server-enforced: illegal transitions return 409, verification
  needs supporting evidence first, and publishing needs a credibility
  score of at least 20.
- **Transparent credibility engine** — every story carries a 0–100 score
  computed from its evidence (source weight, source diversity,
  corroboration, editor confirmation, contested-evidence penalty). The
  factor-by-factor breakdown is shown to readers, never hidden.
- **Fact-check ledger** — claims with verdicts (True / Mostly true /
  Mixed / Misleading / False / Unverified), evidence files, and a verdict
  history. Changing a verdict is recorded.
- **Corrections** — published stories take dated, versioned corrections
  that stay visible on the story.
- **Newsroom desk** — a sidebar workspace with resizable panes: the
  verification queue, the story under review with its credibility gauge
  and evidence form, and live figures (topic heat, verdict counts,
  verification velocity).
- **Roles** — reader (tip, follow topics, flag), reporter (verify, file
  evidence), editor (advance the pipeline, publish, set verdicts,
  post corrections), admin.
- **Duplicate-tip guard** — a tip with a headline already on the desk
  returns 409 and names the existing story.

## Standout feature

The credibility engine. It is not a badge slapped on a story: it is the
rule that decides whether a story may be published at all, and every
point of the score is explained to the reader. Combined with the public
debunked state and versioned corrections, the newsroom's work is
auditable end to end.

## Tech stack

- **Backend:** Express, Mongoose, JWT auth, Socket.io, mongodb-memory-server
  (in-memory fallback with a real Atlas URI option)
- **Frontend:** React + Vite, react-router-dom, canvas halftone wire map,
  SVG credibility gauge and SVG displacement hover effect

## Run it locally

```bash
cd server
npm install
node server.js        # API on http://localhost:5000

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

Password for all three: `Pressproof123!`

| Role | Email |
| --- | --- |
| Editor | editor@pressproof.example |
| Reporter | reporter@pressproof.example |
| Reader | reader@pressproof.example |

## API overview

| Route | What it does |
| --- | --- |
| `GET /api/health` | Service status |
| `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | Auth |
| `GET /api/stories?status=&topic=&q=` | List stories (text search included) |
| `GET /api/stories/:id` | One story, with credibility, history and corrections |
| `POST /api/stories` | Submit a tip (signed in) |
| `PATCH /api/stories/:id/status` | Advance the pipeline (editor/admin, state-machine enforced) |
| `PATCH /api/stories/:id/assign` | Assign a story (editor/admin) |
| `POST /api/stories/:id/evidence` | File evidence (reporter/editor/admin) |
| `POST /api/stories/:id/flag` | Flag for review (one per reader) |
| `POST /api/stories/:id/corrections` | Post a correction (editor/admin) |
| `GET /api/claims?verdict=&topic=` | Fact-check ledger |
| `POST /api/claims` · `POST /api/claims/:id/evidence` · `PATCH /api/claims/:id/verdict` | Claims (editor verdicts) |
| `GET /api/desk/queue` | Unpublished queue (reporter/editor/admin) |
| `GET /api/desk/analytics` | Live figures: counts, topic heat, verdicts, median hours to publish, average credibility |
| `GET /api/desk/topics` · `POST /api/desk/topics/:topic/follow` | Topics with counts and follows |

## Design

Newsprint tabloid over terminal noir: paper and ink, halftone dots,
shouting Anton headlines, hairline rules, and a phosphor-green wire
feed. Sticky stacking lead cards, a resizable-pane newsroom workspace,
ink-bleed route transitions, mechanical stepped motion, a generative
halftone canvas driven by live topic counts, and SVG displacement
distortion on story-card hover.

© 2026 Akhand
