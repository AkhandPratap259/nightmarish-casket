import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingsApi, departuresApi, fmtDate, fmtDuration, fmtTime, inr, reviewsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';
import SignalCanvas from '../components/SignalCanvas.jsx';

export default function DepartureDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [departure, setDeparture] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [berthType, setBerthType] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const closeBook = useCallback(() => setBookOpen(false), []);

  const load = useCallback(() => {
    departuresApi.get(id)
      .then((d) => {
        setDeparture(d.departure);
        setBerthType((prev) => prev || d.departure.berthTypes[0] || '');
        setState('ready');
      })
      .catch((e) => { setError(e.message); setState('error'); });
    reviewsApi.forDeparture(id).then((d) => setReviews(d.reviews)).catch(() => setReviews([]));
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  async function book() {
    try {
      const d = await bookingsApi.create({ departureId: id, berthType });
      setBookOpen(false);
      setNotice(`Berth booked — ${d.berthsLeft} left on ${departure.title}. Check in from My berths when you reach the platform.`);
      load();
    } catch (e) {
      setBookOpen(false);
      setNotice(e.message);
    }
  }
  async function review(e) {
    e.preventDefault();
    try {
      const d = await reviewsApi.create({ departureId: id, rating: Number(rating), comment });
      setNotice(`Review posted. Conductor rating is now ${d.conductorRating.ratingAvg} from ${d.conductorRating.ratingCount}.`);
      setComment('');
      load();
    } catch (err) { setNotice(err.message); }
  }
  async function cancelDeparture() {
    try {
      await departuresApi.cancel(id);
      setNotice('Departure cancelled. It no longer accepts bookings.');
      load();
    } catch (e) { setNotice(e.message); }
  }

  if (state === 'loading') {
    return <main id="main" className="wrap page" tabIndex={-1}><p className="muted mono" role="status">READING THE CHART…</p></main>;
  }
  if (state === 'error' || !departure) {
    return (
      <main id="main" className="wrap page" tabIndex={-1}>
        <h1>Departure not found</h1>
        <p className="error-box" role="alert">{error || 'That departure is not on the board.'}</p>
        <p><Link to="/departures" className="btn btn-ghost">Back to departures</Link></p>
      </main>
    );
  }
  const d = departure;
  const isOwner = user && (user.role === 'admin' || String(d.conductor?.id) === String(user.id));
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker mono">{d.trainName} · {d.coachType} · {d.status.toUpperCase()}</p>
      <h1>{d.title}</h1>
      <p className="route-line big">{d.fromCity} → {d.toCity}</p>
      <p className="muted mono">
        Departs {fmtDate(d.departsAt)} at {fmtTime(d.departsAt)} · {fmtDuration(d.durationMinutes)} overnight · {inr(d.priceInr)}
      </p>
      <p className="lede">{d.description}</p>
      <p className="muted">
        Berths offered: {d.berthTypes.join(', ')} · {d.berthsLeft} of {d.berthsTotal} left ·
        Conductor {d.conductor?.name}
        {d.conductor?.ratingCount ? ` (${Number(d.conductor.ratingAvg).toFixed(1)} from ${d.conductor.ratingCount} reviews)` : ' (new conductor)'}
      </p>

      <SignalCanvas departures={[d]} height={130} className="detail-signal" />

      <section className="paper detail-score" aria-label="Berth Fit Score breakdown">
        <h2>Berth Fit Score{user ? ` for ${user.name}` : ' (guest)'}</h2>
        <ScoreGauge score={d.score} factors={d.factors} showFactors size="lg" />
        {!user && <p className="muted">Guest score: personal factors sit at a labelled neutral midpoint. Sign in for your own.</p>}
      </section>

      {notice && <p className="notice" role="status">{notice}</p>}
      <div className="hero-actions">
        {d.status === 'cancelled' ? (
          <p className="error-box">This departure has been cancelled.</p>
        ) : !user ? (
          <Link to="/login" className="btn">Sign in to book a berth</Link>
        ) : user.role === 'member' ? (
          <button type="button" className="btn" onClick={() => setBookOpen(true)} disabled={d.berthsLeft === 0}>
            {d.berthsLeft === 0 ? 'Fully booked' : 'Book a berth'}
          </button>
        ) : (
          <p className="muted">Conductors and admins run the board — members book the berths.</p>
        )}
        {isOwner && d.status === 'active' && (
          <button type="button" className="btn btn-ghost" onClick={cancelDeparture}>Cancel this departure</button>
        )}
        <Link to="/departures" className="btn btn-ghost">All departures</Link>
      </div>

      <section aria-label="Reviews" className="reviews">
        <h2>Passenger reviews</h2>
        {reviews.length === 0 ? (
          <p className="muted">No reviews yet for this departure.</p>
        ) : (
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r._id} className="paper">
                <p><strong>{r.rating}/5</strong> — {r.member?.name || 'Passenger'}</p>
                <p>{r.comment}</p>
              </li>
            ))}
          </ul>
        )}
        {user && user.role === 'member' && (
          <form className="stack-form" onSubmit={review}>
            <h3>Review this departure</h3>
            <p className="muted">Only members with a booking on this departure can review it.</p>
            <label>Rating (1–5)
              <input type="number" min="1" max="5" value={rating} onChange={(e) => setRating(e.target.value)} />
            </label>
            <label>Comment
              <textarea rows="3" value={comment} onChange={(e) => setComment(e.target.value)} />
            </label>
            <button type="submit" className="btn btn-ghost">Post review</button>
          </form>
        )}
      </section>

      <Modal open={bookOpen} title={`Book a berth — ${d.title}`} onClose={closeBook}>
        <p>{d.fromCity} → {d.toCity} · {fmtDate(d.departsAt)} {fmtTime(d.departsAt)} · {d.coachType} · {inr(d.priceInr)}</p>
        <p className="muted">{d.berthsLeft} of {d.berthsTotal} berths left. The claim is atomic: if the last berth goes first, you get an honest 409, not a phantom booking.</p>
        <label>Berth type
          <select value={berthType} onChange={(e) => setBerthType(e.target.value)}>
            {d.berthTypes.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={book}>Confirm booking</button>
          <button type="button" className="btn btn-ghost" onClick={closeBook}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
