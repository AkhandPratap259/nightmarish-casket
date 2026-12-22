import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtDuration, fmtTime, genreLabel, inr, reviewsApi, sessionsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

export default function SessionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [session, setSession] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hold, setHold] = useState(0);
  const holdRaf = useRef(null);
  function startHold() { const t0 = Date.now(); const tick = () => { const v = Math.min(1, (Date.now() - t0) / 800); setHold(v); if (v >= 1) { confirmBooking(); return; } holdRaf.current = requestAnimationFrame(tick); }; holdRaf.current = requestAnimationFrame(tick); }
  function endHold() { if (holdRaf.current) cancelAnimationFrame(holdRaf.current); setHold(0); }

  const load = useCallback(() => {
    sessionsApi.get(id).then((d) => setSession(d.session)).catch((e) => setError(e.message));
    reviewsApi.forSession(id).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [id]);
  useEffect(load, [load]);

  async function confirmBooking() {
    setError('');
    try {
      const d = await bookingsApi.create({ sessionId: id, note });
      setBookOpen(false);
      setNotice(`Station reserved — ${d.stationsLeft} left. See it under My bookings.`);
      load();
    } catch (e) { setError(e.message); setBookOpen(false); }
  }
  async function cancelSession() {
    setError('');
    try {
      await sessionsApi.cancel(id);
      setNotice('Arcade night cancelled.');
      load();
    } catch (e) { setError(e.message); }
  }
  async function submitReview(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await reviewsApi.create({ sessionId: id, rating: Number(rating), comment });
      setNotice(`Review saved. Host rating now ${d.hostRating.ratingAvg} from ${d.hostRating.ratingCount}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!session) {
    return (
      <main id="main" className="wrap page" tabIndex={-1}>
        <h1>Arcade night</h1>
        {error
          ? <p className="notice notice-error" role="alert">{error} <Link to="/sessions">Back to arcade nights</Link></p>
          : <p className="muted mono">WARMING UP THE CRT…</p>}
      </main>
    );
  }

  const isOwner = user && session.host && (user.id === session.host.id || user.role === 'admin');
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p><Link to="/sessions">← All arcade nights</Link></p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <div className="detail-split">
        <aside className="detail-sticky panel">
          <p className="eyebrow mono">{genreLabel(session.genre)} · {session.difficulty}</p>
          <ScoreGauge score={session.score} factors={session.factors} showFactors size="lg" transitionName={`session-gauge-${id}`} />
          <p className="muted">{user ? `Scored for ${user.name}.` : 'Guest score — sign in for your personal fit.'}</p>
          <p className="price price-lg">{inr(session.priceInr)}</p>
          <p className="muted">{session.stationsLeft} of {session.stationsTotal} stations open · status {session.status}</p>
          {user?.role === 'player' && session.status === 'active' && (
            <button type="button" className="btn" onClick={() => setBookOpen(true)}>Book a station</button>
          )}
          {!user && <p><Link to="/login" className="btn">Sign in to book</Link></p>}
          {(user?.role === 'host' || user?.role === 'admin') && (
            <p className="muted">Hosts and admins run arcade nights — booking is for players.</p>
          )}
          {isOwner && session.status === 'active' && (
            <button type="button" className="btn btn-ghost" onClick={cancelSession}>Cancel this arcade night</button>
          )}
        </aside>
        <section className="detail-scroll">
          <h1 style={{ viewTransitionName: `session-title-${id}` }}>{session.title}</h1>
          <p className="session-location">{session.location}</p>
          <p className="muted mono">
            {fmtDate(session.startsAt)} · {fmtTime(session.startsAt)} · {fmtDuration(session.durationMinutes)} · cabinet-condition index {session.cabinetIndex}
          </p>
          <div className="detail-track" role="img" aria-label={`Cabinet-condition index ${session.cabinetIndex} on a 0 to 100 scale`}>
            <span className="detail-track-fill" style={{ width: `${Math.min(100, session.cabinetIndex)}%` }} />
            <span className="detail-bubble" style={{ left: `${Math.min(100, session.cabinetIndex)}%` }} />
          </div>
          <p className="mono muted">cabinet-condition index 0–100 (demo value; higher is a cleaner cabinet)</p>
          <p>{session.description}</p>
          <h2>Line-up</h2>
          <ul className="chip-list">
            {(session.features || []).map((s) => <li key={s} className="chip">{s}</li>)}
          </ul>
          <h2>Your host</h2>
          <p>
            {session.host?.name}
            {session.host?.ratingCount
              ? ` — ${Number(session.host.ratingAvg).toFixed(1)} from ${session.host.ratingCount} review${session.host.ratingCount === 1 ? '' : 's'}`
              : ' — new host, no reviews yet'}
          </p>
          <h2>Reviews</h2>
          {reviews.length === 0 && <p className="muted">No reviews yet. Reserve a station, play the night, and be the first.</p>}
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r._id} className="panel">
                <strong>{r.rating}/5</strong> · {r.player?.name}
                <p>{r.comment}</p>
              </li>
            ))}
          </ul>
          {user?.role === 'player' && (
            <form className="form-grid panel" onSubmit={submitReview}>
              <h2 className="span-2">Review this arcade night</h2>
              <label>Rating (1–5)
                <input type="number" min="1" max="5" value={rating} onChange={(e) => setRating(e.target.value)} />
              </label>
              <label>Comment
                <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the arcade night?" />
              </label>
              <button type="submit" className="btn">Save review</button>
              <p className="muted span-2">Reviews need a booking on this arcade night, one per player.</p>
            </form>
          )}
        </section>
      </div>

      <Modal open={bookOpen} title={`Book a station — ${session.title}`} onClose={() => setBookOpen(false)}>
        <p>{session.location} · {fmtDate(session.startsAt)} {fmtTime(session.startsAt)} · cabinet-condition index {session.cabinetIndex}</p>
        <p className="muted">Cabinet Fit Score {session.score}/100 · {session.stationsLeft} of {session.stationsTotal} stations open · {inr(session.priceInr)}</p>
        <label className="modal-field">Note for your host (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="First arcade night — end station if possible" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-hold" onPointerDown={startHold} onPointerUp={endHold} onPointerLeave={endHold} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) startHold(); }} onKeyUp={endHold}><span className="hold-fill" style={{ width: `${hold * 100}%` }} aria-hidden="true" /><span>Hold to confirm booking</span></button>
          <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
