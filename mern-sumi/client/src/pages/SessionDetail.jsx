import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtTime, inr, reviewsApi, sessionsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import InkStroke from '../components/InkStroke.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

export default function SessionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    sessionsApi.get(id).then((d) => setSession(d.session)).catch((e) => setError(e.message));
    reviewsApi.forSession(id).then((d) => setReviews(d.reviews)).catch(() => setReviews([]));
  }, [id]);
  useEffect(load, [load]);

  async function book() {
    setBusy(true); setError(''); setNotice('');
    try {
      const d = await bookingsApi.create({ sessionId: id, note });
      setBookOpen(false);
      setNotice(`Seat booked — ${d.seatsLeft} left. See it in My seats.`);
      load();
    } catch (e) { setError(e.message); setBookOpen(false); }
    finally { setBusy(false); }
  }
  async function cancelSession() {
    setError(''); setNotice('');
    try { await sessionsApi.cancel(id); setNotice('Session cancelled.'); load(); }
    catch (e) { setError(e.message); }
  }
  async function review(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await reviewsApi.create({ sessionId: id, rating: Number(rating), comment });
      setNotice(`Review saved — instructor now ${d.instructorRating.ratingAvg} from ${d.instructorRating.ratingCount}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!session && !error) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Unrolling the washi…</p></main>;
  if (!session) return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Session not found</h1><p className="error" role="alert">{error}</p>
      <Link to="/sessions" className="btn">Back to sessions</Link>
    </main>
  );
  const isInstructor = user && (user.role === 'admin' || String(session.instructor?.id) === String(user.id));
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">{session.script} · {session.level} · {session.city}</p>
      <h1>{session.title}</h1>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="detail-grid">
        <section className="tile detail-main" aria-label="Session details">
          <span className="tape tape-tl" aria-hidden="true" />
          <InkStroke session={session} className="detail-stroke" />
          <p>{session.description}</p>
          <ul className="fact-list">
            <li><span>Instructor</span><strong>{session.instructor?.name}{session.instructor?.ratingCount ? ` · ${session.instructor.ratingAvg} (${session.instructor.ratingCount})` : ''}</strong></li>
            <li><span>When</span><strong>{fmtDate(session.startsAt)} at {fmtTime(session.startsAt)}</strong></li>
            <li><span>Length</span><strong>{session.durationMinutes} minutes</strong></li>
            <li><span>Venue</span><strong>{session.venue || session.city}</strong></li>
            <li><span>Materials</span><strong>{session.materials}</strong></li>
            <li><span>Seats</span><strong>{session.seatsLeft} of {session.seatsTotal} left</strong></li>
            <li><span>Price</span><strong>{inr(session.priceInr)}</strong></li>
            <li><span>Status</span><strong>{session.status}</strong></li>
          </ul>
          <div className="hero-actions">
            {session.status === 'active' && session.seatsLeft > 0 && (!user || user.role === 'member') && (
              <button type="button" className="btn" onClick={() => (user ? setBookOpen(true) : navigate('/login'))}>Book a seat</button>
            )}
            {session.status === 'active' && session.seatsLeft === 0 && <p className="muted">This session is full.</p>}
            {isInstructor && session.status === 'active' && (
              <button type="button" className="btn btn-ghost" onClick={cancelSession}>Cancel session</button>
            )}
            <Link to="/sessions" className="btn btn-ghost">All sessions</Link>
          </div>
        </section>
        <section className="tile" aria-label="Stroke fit score">
          <h2 className="tile-title">Stroke Fit Score</h2>
          <ScoreGauge score={session.score} factors={session.factors} showFactors size="lg" />
          <p className="muted">Five factors, shown in full — they always sum to the score.</p>
        </section>
      </div>

      <section aria-label="Reviews" className="reviews">
        <h2>Reviews</h2>
        {reviews.length === 0 && <p className="empty">No reviews yet — the first stroke is still wet.</p>}
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r._id} className="review-card">
              <strong>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</strong>
              <span> {r.member?.name}</span>
              <p>{r.comment}</p>
            </li>
          ))}
        </ul>
        {user && user.role === 'member' && (
          <form onSubmit={review} className="form-card review-form">
            <h3>Review this session</h3>
            <label>Rating (1–5)
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label>Comment<textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} /></label>
            <button type="submit" className="btn btn-small">Save review</button>
            <p className="muted">Reviews need a booking first, and each member reviews once.</p>
          </form>
        )}
      </section>

      <Modal open={bookOpen} title={`Book a seat — ${session.title}`} onClose={() => setBookOpen(false)}>
        <p>{fmtDate(session.startsAt)} at {fmtTime(session.startsAt)} · {session.durationMinutes} minutes · {inr(session.priceInr)}</p>
        <p className="muted">Stroke fit {session.score}/100 · {session.seatsLeft} seats left. The claim is atomic — if the last seat goes first, you will be told, never double-booked.</p>
        <label>Note for the instructor (optional)
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Left-handed, first time with a brush…" />
        </label>
        <div className="hero-actions">
          <button type="button" className="btn" disabled={busy} onClick={book}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
