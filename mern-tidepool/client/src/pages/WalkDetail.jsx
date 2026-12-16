import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtDuration, fmtTime, habitatLabel, inr, reviewsApi, walksApi } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

export default function WalkDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [walk, setWalk] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    walksApi.get(id).then((d) => setWalk(d.walk)).catch((e) => setError(e.message));
    reviewsApi.forWalk(id).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [id]);
  useEffect(load, [load]);

  async function confirmBooking() {
    setError('');
    try {
      const d = await bookingsApi.create({ walkId: id, note });
      setBookOpen(false);
      setNotice(`Spot booked — ${d.spotsLeft} left. See it under My spots.`);
      load();
    } catch (e) { setError(e.message); setBookOpen(false); }
  }
  async function cancelWalk() {
    setError('');
    try {
      await walksApi.cancel(id);
      setNotice('Walk cancelled.');
      load();
    } catch (e) { setError(e.message); }
  }
  async function submitReview(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await reviewsApi.create({ walkId: id, rating: Number(rating), comment });
      setNotice(`Review saved. Guide rating now ${d.guideRating.ratingAvg} from ${d.guideRating.ratingCount}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!walk) {
    return (
      <main id="main" className="wrap page" tabIndex={-1}>
        <h1>Walk</h1>
        {error
          ? <p className="notice notice-error" role="alert">{error} <Link to="/walks">Back to walks</Link></p>
          : <p className="muted mono">READING THE TIDE TABLE…</p>}
      </main>
    );
  }

  const isOwner = user && walk.guide && (user.id === walk.guide.id || user.role === 'admin');
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p><Link to="/walks">← All walks</Link></p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      <div className="detail-split">
        <aside className="detail-sticky glass panel">
          <p className="eyebrow mono">{habitatLabel(walk.habitat)} · {walk.difficulty}</p>
          <ScoreGauge score={walk.score} factors={walk.factors} showFactors size="lg" transitionName={`walk-gauge-${id}`} />
          <p className="muted">{user ? `Scored for ${user.name}.` : 'Guest score — sign in for your personal fit.'}</p>
          <p className="price price-lg">{inr(walk.priceInr)}</p>
          <p className="muted">{walk.spotsLeft} of {walk.spotsTotal} spots left · status {walk.status}</p>
          {user?.role === 'member' && walk.status === 'active' && (
            <button type="button" className="btn" onClick={() => setBookOpen(true)}>Book a spot</button>
          )}
          {!user && <p><Link to="/login" className="btn">Sign in to book</Link></p>}
          {(user?.role === 'guide' || user?.role === 'admin') && (
            <p className="muted">Guides and admins lead walks — booking is for members.</p>
          )}
          {isOwner && walk.status === 'active' && (
            <button type="button" className="btn btn-ghost" onClick={cancelWalk}>Cancel this walk</button>
          )}
        </aside>
        <section className="detail-scroll">
          <h1 style={{ viewTransitionName: `walk-title-${id}` }}>{walk.title}</h1>
          <p className="walk-location">{walk.location}</p>
          <p className="muted mono">
            {fmtDate(walk.startsAt)} · {fmtTime(walk.startsAt)} · {fmtDuration(walk.durationMinutes)} · tide {walk.tideHeightM} m
          </p>
          <div className="tide-track" role="img" aria-label={`Tide height ${walk.tideHeightM} metres on a 0 to 2.5 metre scale`}>
            <span className="tide-track-fill" style={{ width: `${Math.min(100, (walk.tideHeightM / 2.5) * 100)}%` }} />
            <span className="tide-bubble chrome-bubble" style={{ left: `${Math.min(100, (walk.tideHeightM / 2.5) * 100)}%` }} />
          </div>
          <p className="mono muted">tide track 0–2.5 m (schematic scale, labelled height is the data)</p>
          <p>{walk.description}</p>
          <h2>Looking for</h2>
          <ul className="chip-list">
            {(walk.speciesFocus || []).map((s) => <li key={s} className="chip">{s}</li>)}
          </ul>
          <h2>Your guide</h2>
          <p>
            {walk.guide?.name}
            {walk.guide?.ratingCount
              ? ` — ${Number(walk.guide.ratingAvg).toFixed(1)} from ${walk.guide.ratingCount} review${walk.guide.ratingCount === 1 ? '' : 's'}`
              : ' — new guide, no reviews yet'}
          </p>
          <h2>Reviews</h2>
          {reviews.length === 0 && <p className="muted">No reviews yet. Book a spot, wade, and be the first.</p>}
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
              <h2 className="span-2">Review this walk</h2>
              <label>Rating (1–5)
                <input type="number" min="1" max="5" value={rating} onChange={(e) => setRating(e.target.value)} />
              </label>
              <label>Comment
                <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did the tide leave?" />
              </label>
              <button type="submit" className="btn">Save review</button>
              <p className="muted span-2">Reviews need a booking on this walk, one per member.</p>
            </form>
          )}
        </section>
      </div>

      <Modal open={bookOpen} title={`Book a spot — ${walk.title}`} onClose={() => setBookOpen(false)}>
        <p>{walk.location} · {fmtDate(walk.startsAt)} {fmtTime(walk.startsAt)} · tide {walk.tideHeightM} m</p>
        <p className="muted">Tide Fit Score {walk.score}/100 · {walk.spotsLeft} of {walk.spotsTotal} spots left · {inr(walk.priceInr)}</p>
        <label className="modal-field">Note for your guide (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="First rockpool walk, reef shoes size 8" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={confirmBooking}>Confirm booking</button>
          <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
