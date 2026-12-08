# HarvestHub — Farm-to-Door Produce Boxes

A MERN app for weekly farm produce boxes. Farmers list what they actually
picked, every box carries a transparent freshness score with the maths
shown, and a limited box is claimed atomically — hold to confirm, and the
last box has exactly one winner.

## What it does

- **Memphis pop + neo-brutalist landing** — a masonry waterfall of this
  week's boxes under a multi-layer parallax confetti field, with a live
  stat strip computed from real farms, boxes and stock (no invented
  numbers). The pick of the week gets a full freshness gauge on the hero.
- **Transparent 0–100 Freshness & Value score** — every box shows the
  maths factor by factor: harvest recency (35), farm distance (25),
  in-season share (20), price vs the local market (20). The gauge, the
  factor bars and the verdict all come from the box and its farm.
- **Atomic box claim** — stock is decremented with a conditional update
  (`stock >= qty`), so two concurrent claims for the last box have exactly
  one winner; the loser gets a 409 that names how many are left.
  Cancelling an order returns the stock at once.
- **Kanban order pipeline** — ordered → packed → out for delivery →
  delivered, plus cancelled. Farmers and admins advance orders with a
  button or by dragging a card right; customers cancel with a
  hold-to-confirm while the box is still ordered or packed.
- **Hold-to-confirm** — placing or cancelling an order needs a press-and-
  hold of about a second (pointer or keyboard). A tap alone never orders.
- **Roles** — customer (claim boxes, track and cancel own orders), farmer
  (list farms and boxes for their own farm, advance their orders), admin
  (everything, plus all orders).
- **Live feed** — Socket.io announcements for orders, cancellations,
  status moves and stock changes, shown on the dashboard.
- **The desk** — live figures (farms, boxes, boxes left, orders, revenue,
  average freshness), orders by status, the freshest boxes, a price-vs-
  mandi savings chart drawn from the live boxes, and orders by farm.

## Standout feature

The atomic claim plus the transparent freshness score. A box is not a form
that hopes for the best: the stock claim is a database-level conditional
update, race-tested so two people holding "confirm" on the last box cannot
both win. And a box's score is never a mystery number — the gauge shows
every factor and its points, so a customer can see exactly why one box
scores 92 and another 61.

## Tech stack

- **Backend:** Express, Mongoose, JWT auth, Socket.io, mongodb-memory-server
  (in-memory fallback with a real Atlas URI option)
- **Frontend:** React + Vite, react-router-dom, Socket.io client

## Run it locally

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
```

Server on http://localhost:5000, client on http://localhost:5173.

## Demo accounts

Password for all three: `HarvestHub123!`

| Role | Email |
|---|---|
| Customer — Demo Customer | customer@harvesthub.example |
| Farmer — Demo Farmer | farmer@harvesthub.example |
| Admin — Ada | admin@harvesthub.example |

## Design

Day 35 of the daily MERN series. Design DNA: Memphis pop (squiggles,
confetti, clashing brights) with neo-brutalist surface (thick ink borders,
hard offset shadows, flat colour); masonry waterfall + Kanban lanes; Bebas
Neue + Karla; multi-layer parallax + hold-to-confirm and swipe gestures;
glitch-cut transitions; snappy spring motion.

## Deploy

See `~/workspace/goals/mern-daily-project/DEPLOYMENT_GUIDE.md` — the same
steps as every project in this series (Render web service + MongoDB Atlas
Cluster0, root directory `mern-harvesthub/`, build command
`NODE_ENV=development npm run setup && npm run build`).
