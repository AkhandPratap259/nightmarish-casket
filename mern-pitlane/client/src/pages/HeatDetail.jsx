import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtDuration, fmtTime, kartClassLabel, inr, reviewsApi, heatsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

export default function HeatDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [heat, setHeat] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    heatsApi.get(id).then((d) => setHeat(d.heat)).catch((e) => setError(e.message));
    reviewsApi.forHeat(id).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [id]);
  useEffect(load, [load]);

  async function confirmBooking() {
    setError('');
    try {
      const d = await bookingsApi.create({ heatId: id, note });
      setBookOpen(false);
      setNotice(`Kart booked — ${d.kartsLeft} left. See it under My bookings.`);
      load();
    } catch (e) { setError(e.message); setBookOpen(false); }
  }
  async function cancelHeat() {
    setError('');
    try {
      await heatsApi.cancel(id);
      setNotice('Heat cancelled.');
      load();
    } catch (e) { setError(e.message); }
  }
  async function submitReview(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await reviewsApi.create({ heatId: id, rating: Number(rating), comment });
      setNotice(`Review saved. Marshal rating now ${d.marshalRating.ratingAvg} from ${d.marshalRating.ratingCount}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!heat) {
    return (
      <main id="main" className="wrap page" tabIndex={-1}>
        <h1>Heat</h1>
        {error
          ? <p className="notice notice-error" role="alert">{error} <Link to="/heats">Back to heats</Link></p>
          : <p className="muted mono">READING THE TIMING SCREEN…</p>}
      </main>
    );
  }

  const isOwner = user && heat.marshal && (user.id === heat.marshal.id || user.role === 'admin');
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p><Link to="/heats">← All heats</Link></p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <div className="detail-split">
        <aside className="detail-sticky glass panel">
          <p className="eyebrow mono">{kartClassLabel(heat.kartClass)} · {heat.difficulty}</p>
          <ScoreGauge score={heat.score} factors={heat.factors} showFactors size="lg" transitionName={`heat-gauge-${id}`} />
          <p className="muted">{user ? `Scored for ${user.name}.` : 'Guest score — sign in for your personal fit.'}</p>
          <p className="price price-lg">{inr(heat.priceInr)}</p>
          <p className="muted">{heat.kartsLeft} of {heat.kartsTotal} karts left · status {heat.status}</p>
          {user?.role === 'member' && heat.status === 'active' && (
            <button type="button" className="btn" onClick={() => setBookOpen(true)}>Book a kart</button>
          )}
          {!user && <p><Link to="/login" className="btn">Sign in to book</Link></p>}
          {(user?.role === 'marshal' || user?.role === 'admin') && (
            <p className="muted">Marshals and admins lead heats — booking is for members.</p>
          )}
          {isOwner && heat.status === 'active' && (
            <button type="button" className="btn btn-ghost" onClick={cancelHeat}>Cancel this heat</button>
          )}
        </aside>
        <section className="detail-scroll">
          <h1 style={{ viewTransitionName: `heat-title-${id}` }}>{heat.title}</h1>
          <p className="heat-location">{heat.location}</p>
          <p className="muted mono">
            {fmtDate(heat.startsAt)} · {fmtTime(heat.startsAt)} · {fmtDuration(heat.durationMinutes)} · grip index {heat.gripIndex}
          </p>
          <div className="grip-track" role="img" aria-label={`Grip index ${heat.gripIndex} on a 0 to 100 scale`}>
            <span className="grip-track-fill" style={{ width: `${Math.min(100, heat.gripIndex)}%` }} />
            <span className="grip-bubble clay-dot" style={{ left: `${Math.min(100, heat.gripIndex)}%` }} />
          </div>
          <p className="mono muted">grip index 0–100 (demo value; 70–90 is the sweet spot)</p>
          <p>{heat.description}</p>
          <h2>Track features</h2>
          <ul className="chip-list">
            {(heat.features || []).map((s) => <li key={s} className="chip">{s}</li>)}
          </ul>
          <h2>Your marshal</h2>
          <p>
            {heat.marshal?.name}
            {heat.marshal?.ratingCount
              ? ` — ${Number(heat.marshal.ratingAvg).toFixed(1)} from ${heat.marshal.ratingCount} review${heat.marshal.ratingCount === 1 ? '' : 's'}`
              : ' — new marshal, no reviews yet'}
          </p>
          <h2>Reviews</h2>
          {reviews.length === 0 && <p className="muted">No reviews yet. Book a kart, race, and be the first.</p>}
          <ul className="review-list">
            {reviews.map((r) => (
              <li key={r._id} className="glass panel">
                <strong>{r.rating}/5</strong> · {r.member?.name}
                <p>{r.comment}</p>
              </li>
            ))}
          </ul>
          {user?.role === 'member' && (
            <form className="form-grid glass panel" onSubmit={submitReview}>
              <h2 className="span-2">Review this heat</h2>
              <label>Rating (1–5)
                <input type="number" min="1" max="5" value={rating} onChange={(e) => setRating(e.target.value)} />
              </label>
              <label>Comment
                <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the heat?" />
              </label>
              <button type="submit" className="btn">Save review</button>
              <p className="muted span-2">Reviews need a booking on this heat, one per member.</p>
            </form>
          )}
        </section>
      </div>

      <Modal open={bookOpen} title={`Book a kart — ${heat.title}`} onClose={() => setBookOpen(false)}>
        <p>{heat.location} · {fmtDate(heat.startsAt)} {fmtTime(heat.startsAt)} · grip index {heat.gripIndex}</p>
        <p className="muted">Pit Fit Score {heat.score}/100 · {heat.kartsLeft} of {heat.kartsTotal} karts left · {inr(heat.priceInr)}</p>
        <label className="modal-field">Note for your marshal (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="First rookie heat, helmet size M" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={confirmBooking}>Confirm booking</button>
          <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
