import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import GooeyBlobs from '../components/GooeyBlobs.jsx';
import Marquee from '../components/Marquee.jsx';
import RideDeck from '../components/RideDeck.jsx';
import RideGauge from '../components/RideGauge.jsx';
import { ridesApi, inr, fmtDate, fmtTime } from '../api.js';

export default function Landing() {
  const [rides, setRides] = useState([]);
  const [feed, setFeed] = useState([]);
  const [saved, setSaved] = useState([]);
  const [passed, setPassed] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    ridesApi.list({ sort: 'score' })
      .then((d) => setRides(d.rides))
      .catch(() => setError('The rides could not be loaded. Check the server is running and refresh.'));
    const socket = io('/', { path: '/socket.io' });
    socket.emit('join');
    socket.on('booking', (ev) => setFeed((f) => [{ text: `${ev.seats} seat${ev.seats === 1 ? '' : 's'} booked — ${ev.origin} → ${ev.destination} on ${ev.date}`, at: Date.now() }, ...f].slice(0, 6)));
    socket.on('booking-cancelled', (ev) => setFeed((f) => [{ text: `Seats freed up — ${ev.origin} → ${ev.destination}`, at: Date.now() }, ...f].slice(0, 6)));
    socket.on('ride-added', (ev) => setFeed((f) => [{ text: `New ride listed: ${ev.origin} → ${ev.destination} at ${ev.departureTime}`, at: Date.now() }, ...f].slice(0, 6)));
    return () => socket.disconnect();
  }, []);

  const featured = rides.slice(0, 3);
  const avgScore = rides.length ? Math.round(rides.reduce((s, x) => s + x.rideScore.score, 0) / rides.length) : 0;
  const cheapest = rides.length ? Math.min(...rides.map((r) => r.pricePerSeat)) : 0;
  const seatsLeft = rides.reduce((s, x) => s + x.seatsLeft, 0);
  const topScore = rides.length ? Math.max(...rides.map((r) => r.rideScore.score)) : 0;
  const marqueeItems = rides.map((r) => `${r.origin} → ${r.destination} · ${fmtTime(r.departureTime)} · ${r.seatsLeft} seat${r.seatsLeft === 1 ? '' : 's'} · ${inr(r.pricePerSeat)}`);

  return (
    <div className="landing">
      <section className="hero">
        <GooeyBlobs />
        <div className="hero-inner">
          <p className="kicker">Neighbourhood carpool · Unnao — Lucknow — Kanpur</p>
          <h1>Your commute, minus the <span className="ink-accent">lonely drive.</span></h1>
          <p className="lede">Share a seat on the daily run to work — every ride scored 0–100 on real driver ratings, fare against the median, free seats, route directness and CO₂ saved. The maths is on every card. Grab a seat before someone else does.</p>
          <div className="hero-cta">
            <Link className="btn primary" to="/rides">Find a ride</Link>
            <a className="btn ghost" href="#how">How it works ↓</a>
          </div>
          <div className="stat-strip" role="list">
            <div role="listitem"><strong>{rides.length}</strong><span>rides listed</span></div>
            <div role="listitem"><strong>{seatsLeft}</strong><span>seats free</span></div>
            <div role="listitem"><strong>{avgScore}/100</strong><span>average ride score</span></div>
            <div role="listitem"><strong>{cheapest ? inr(cheapest) : '—'}</strong><span>cheapest seat</span></div>
            <div role="listitem"><strong>{topScore ? `${topScore}/100` : '—'}</strong><span>best ride today</span></div>
          </div>
        </div>
        <div className="hero-collage" aria-label="Top rides today">
          {featured.map((ride, i) => (
            <article key={ride._id} className={`collage-card tilt-${i + 1}`}>
              <p className="collage-route">{ride.origin} <span aria-hidden="true">→</span> {ride.destination}</p>
              <p className="muted">{fmtDate(ride.date)} · {fmtTime(ride.departureTime)} · {ride.vehicle}</p>
              <RideGauge score={ride.rideScore} compact />
              <p className="collage-price">{inr(ride.pricePerSeat)} <small>/ seat · {ride.seatsLeft} left</small></p>
              <Link className="btn small" to={`/rides/${ride._id}`}>See the ride</Link>
            </article>
          ))}
        </div>
      </section>

      <Marquee items={marqueeItems} ariaLabel="Live rides ticker" />

      {error && <p className="error-box" role="alert">{error}</p>}

      <section className="how" id="how" aria-label="How RideLoop works">
        <div className="section-head">
          <h2>How it works</h2>
          <p>Three steps, no haggling, no empty seats.</p>
        </div>
        <div className="stack-cards">
          <article className="stack-card s1">
            <span className="stack-num">01</span>
            <h3>Find your ride</h3>
            <p>Search by where you are and where you need to be. Every ride shows its score and exactly how that score was earned — rating, fare, free seats, directness, CO₂.</p>
          </article>
          <article className="stack-card s2">
            <span className="stack-num">02</span>
            <h3>Hold to book</h3>
            <p>Pick your seats and press and hold to confirm. The seat is claimed atomically — if two riders grab the last seat at once, only one wins and the other gets a clean answer.</p>
          </article>
          <article className="stack-card s3">
            <span className="stack-num">03</span>
            <h3>Ride together</h3>
            <p>The driver confirms, you meet at the pickup point, and the ride completes. Rate the ride afterwards — your review moves the driver&apos;s score for everyone.</p>
          </article>
        </div>
      </section>

      <section className="command-centre" aria-label="Live activity and how the score works">
        <article className="panel live-panel dark-panel">
          <p className="panel-label">Live wire · bookings as they happen</p>
          {feed.length === 0
            ? <p className="muted">Quiet so far today. Book a seat and this wire lights up.</p>
            : <ul className="live-feed">{feed.map((f, i) => <li key={f.at + i}>{f.text}</li>)}</ul>}
        </article>
        <article className="panel score-panel dark-panel">
          <p className="panel-label">How the score works</p>
          <ul className="score-explainer">
            <li><strong>30</strong> Driver rating — the average of real reviews</li>
            <li><strong>25</strong> Price vs the median seat fare</li>
            <li><strong>15</strong> Seats still free on this ride</li>
            <li><strong>15</strong> Direct route — fewer stops, more points</li>
            <li><strong>15</strong> Green saving — CO₂ saved per seat vs driving alone</li>
          </ul>
        </article>
      </section>

      <section className="deck-section" aria-label="Swipe the rides">
        <div className="section-head">
          <h2>Swipe the deck</h2>
          <p>Drag a card right to save it, left to pass. The deck is the same rides, ranked by ride score.</p>
        </div>
        <RideDeck
          rides={rides}
          saved={saved}
          onSave={(r) => setSaved((prev) => (prev.some((x) => x._id === r._id) ? prev : [...prev, r]))}
          onPass={(r) => setPassed((prev) => [...prev, r])}
        />
        {saved.length > 0 && (
          <div className="shortlist">
            <h3>Your shortlist ({saved.length})</h3>
            <ul>
              {saved.map((r) => <li key={r._id}><Link to={`/rides/${r._id}`}>{r.origin} → {r.destination}</Link> — {fmtDate(r.date)} {fmtTime(r.departureTime)}, {inr(r.pricePerSeat)}/seat, score {r.rideScore.score}</li>)}
            </ul>
          </div>
        )}
      </section>

      <section className="preview" aria-label="Top rides by score">
        <div className="section-head">
          <h2>Top rides today</h2>
          <p>Ranked by the same score you see on every card — no hidden ordering.</p>
        </div>
        <div className="preview-grid">
          {rides.slice(0, 4).map((ride) => (
            <article key={ride._id} className="ride-card">
              <div className="ride-card-head">
                <h3><Link to={`/rides/${ride._id}`}>{ride.origin} → {ride.destination}</Link></h3>
                <span className="seat-chip">{ride.seatsLeft} left</span>
              </div>
              <p className="muted">{fmtDate(ride.date)} · {fmtTime(ride.departureTime)} · {ride.distanceKm} km</p>
              <RideGauge score={ride.rideScore} compact />
              <p className="ride-price">{inr(ride.pricePerSeat)} <small>/ seat · {ride.vehicle}</small></p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
