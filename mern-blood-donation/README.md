# LifeDrop — Blood Donation Coordination Platform

A platform connecting volunteer blood donors with hospitals and blood banks: urgent blood requests, ABO/Rh compatibility matching, donor eligibility checks, expiry-aware blood inventory, donation camps and appointments.

## Standout feature — the compatibility + eligibility engine

This is not plain CRUD. Three pieces of real domain logic run on the server (`server/utils/compatibility.js` + the routes that use it):

1. **ABO/Rh compatibility matrix** — for any blood request, the server computes exactly which donor groups can give to that group (O− is the universal donor, AB+ the universal recipient) and the `GET /api/requests/:id/match` endpoint lists only eligible donors: same city, available, and passing every eligibility rule.
2. **Donor eligibility engine** — a donor is eligible only when all of these pass: last donation at least **56 days** ago, age **18+**, weight **50 kg+**, haemoglobin **12.5 g/dL+** where recorded. `GET /api/donors/me/eligibility` returns the boolean, the reasons when not eligible, and the exact next eligible date.
3. **Expiry-aware inventory** — every blood unit carries a **42-day shelf life** from its collection date, auto-expires (admin expiry sweep), and drives per-group low-stock alerts. Completing a donation stamps the donor's last-donation date and creates a real unit in inventory.

On top of that, the urgency board sorts critical requests first and shows how long each has been waiting, and completing an appointment is a small transaction across donor + unit + appointment — not a single-row update.

## Features

- JWT auth with roles: donor, hospital, admin (registration validates age ≥ 18 and weight ≥ 50 kg for donors)
- Blood requests with filters + pagination, compatibility matching, atomic fulfilment guarded against over-fulfilment, cancel
- Inventory with per-group summary, low-stock flags, expiring-soon warnings, admin expiry sweep
- Appointments: book (eligibility-checked), hold-to-confirm, complete (creates a blood unit), cancel, no-show
- Donation camps: list, create (hospital/admin), join/book a slot (capacity + eligibility checked)
- Analytics from live data: units by blood group, donations per month (last 6 months), fulfilment rate, open critical count
- Live updates over socket.io when requests or inventory change
- Interactive ABO compatibility map (SVG constellation), per-group inventory chart and monthly donation trend chart — all drawn from real API data
- Hold-to-confirm (press and hold ~900 ms) for confirming appointments; swipeable request cards (swipe right to respond, left to dismiss)

## Tech stack

- **Backend:** Express, Mongoose, JWT (jsonwebtoken), bcryptjs, socket.io, mongodb-memory-server
- **Frontend:** React 18 + Vite, react-router-dom, socket.io-client
- **Design:** Aurora glass + Y2K chrome — Anton display + Barlow body, bento grid + timeline spine layouts, page-flip route transitions, playful-bounce motion

## Run locally

### Server (port 5000)

```bash
cd server
npm install
npm run dev
```

### Client (port 5173)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The client proxies `/api` to `http://localhost:5000`, or set `VITE_API_URL` to point elsewhere.

## Demo accounts

All use the password `LifeDrop123!`:

| Role | Email |
| --- | --- |
| Donor | donor@lifedrop.example |
| Hospital | hospital@lifedrop.example |
| Admin | admin@lifedrop.example |

## Sample data

On first boot, when the database is empty, the server seeds demo accounts plus **sample data**: 8 sample donors (mixed groups/cities: Azamgarh, Lucknow, Varanasi, Gorakhpur), 6 sample requests (mixed urgency), 12 sample units across groups with varied collection dates (one already expired), 3 sample camps and one sample appointment. All sample data is labelled "Sample data" in the UI and here.

## How the database works (in-memory fallback)

If `MONGO_URI` is set in `server/.env`, the server connects to that MongoDB. Otherwise it starts an in-memory MongoDB (mongodb-memory-server) — no setup needed.

**Windows on ARM note:** the in-memory fallback forces the x64 mongod binary in server code (`binary: { arch: 'x64' }` when `win32` + `arm64`) and gives it a 60-second launch timeout, because the default 10 seconds is too short under emulation. `server/.env` also ships `MONGOMS_ARCH=x64` as a belt-and-braces default. On a non-ARM machine you can remove the `MONGOMS_ARCH` line.

**A real Atlas URI goes in your own local copy of `server/.env` only and must never be committed.** The shipped `server/.env` contains only safe local-development defaults — no real secrets.

## API overview

| Method & path | Description |
| --- | --- |
| `GET /api/health` | Health check |
| `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` | Auth (register validates donor age/weight) |
| `GET /api/requests` · `POST /api/requests` · `GET /api/requests/:id` | List (filters + pagination), create (hospital), get one |
| `GET /api/requests/:id/match` | Compatible donor groups + eligible donors in the same city |
| `POST /api/requests/:id/respond` | Fulfil units (atomic, guarded against over-fulfilment) |
| `POST /api/requests/:id/cancel` | Cancel a request (hospital/admin) |
| `GET /api/inventory` · `POST /api/inventory` · `POST /api/inventory/:id/use` | List, add unit, mark used |
| `GET /api/inventory/summary` | Per-group available/expired counts + low-stock flags |
| `POST /api/inventory/expire-sweep` | Admin-only: expire past-shelf-life units |
| `GET /api/appointments` · `POST /api/appointments` | List mine, book (eligibility-checked) |
| `POST /api/appointments/:id/confirm` | Hold-to-confirm endpoint |
| `POST /api/appointments/:id/complete` | Hospital-only: stamps last donation + creates a BloodUnit |
| `POST /api/appointments/:id/cancel` · `POST /api/appointments/:id/no-show` | Cancel / no-show |
| `GET /api/appointments/camps/list` · `POST /api/appointments/camps` · `POST /api/appointments/camps/:id/join` | Camps |
| `GET /api/donors/me/eligibility` · `GET /api/donors/me` · `PUT /api/donors/me` | Eligibility + profile |
| `GET /api/analytics/overview` | Units by group, donations/month, fulfilment rate |

## Design DNA

Aurora glass (light, rose/peach/mint/sky aurora blobs, frosted panels) with Y2K chrome accents · Bento grid primary layout, timeline spine accent · Anton + Barlow · Hold-to-confirm + swipe primary interaction, multi-layer parallax secondary · Page-flip transitions · Playful-bounce motion · Signature moment: the interactive ABO compatibility map that re-hues the hero aurora to the selected blood group.
