import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { hikesApi, bookingsApi, reviewsApi, inr, fmtDate, fmtTime } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import ElevationProfile from '../components/ElevationProfile.jsx';
import Modal from '../components/Modal.jsx';
import { useAuth } from '../App.jsx';

export default function HikeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [hike, setHike] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    hikesApi.get(id).then((d) => setHike(d.hike)).catch((e) => setError(e.message));
    reviewsApi.forHike(id).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function confirmBook() {
    setBusy(true); setError('');
    try {
      const d = await bookingsApi.create({ hikeId: id, note });
      setNotice(`Spot booked — ${d.spotsLeft} left. See you at the trailhead.`);
      setBookOpen(false);
      load();
    } catch (e) { setError(e.message); setBookOpen(false); }
    finally { setBusy(false); }
  }

  async function submitReview(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await reviewsApi.create({ hikeId: id, rating: Number(rating), comment });
      setNotice(`Review saved. Guide rating is now ${d.hostRating.avg.toFixed(1)} from ${d.hostRating.count}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  async function cancelHike() {
    setError(''); setNotice('');
    try {
      await hikesApi.cancel(id);
      setNotice('Hike cancelled. Booked hikers keep their booking record; no new spots can be taken.');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!hike && !error) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Reading the route card…</p></main>;
  if (!hike) return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Hike not found</h1>
      <p className="error" role="alert">{error}</p>
      <Link to="/hikes" className="btn btn-small">Back to hikes</Link>
    </main>
  );

  const canBook = user && (user.role === 'member' || user.role === 'admin');
  const canCancel = user && hike.status === 'open' && (user.role === 'admin' || (user.role === 'host' && hike.host && String(hike.host.id) === String(user.id)));

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">{hike.terrain} · {hike.city}</p>
      <h1>{hike.title}</h1>
      <p className="lede">{hike.description}</p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="detail-grid">
        <section className="detail-card" aria-label="Hike details">
          <div className="detail-profile">
            <ElevationProfile title={hike.title} distanceKm={hike.distanceKm} elevationGainM={hike.elevationGainM} large />
          </div>
          <dl className="detail-list">
            <div><dt>Guide</dt><dd>{hike.host?.name}{hike.host?.ratingCount ? ` · ★ ${hike.host.ratingAvg.toFixed(1)} (${hike.host.ratingCount} reviews)` : ' · new guide'}</dd></div>
            <div><dt>When</dt><dd>{fmtDate(hike.startsAt)} at {fmtTime(hike.startsAt)} · {hike.durationMins} minutes</dd></div>
            <div><dt>Difficulty</dt><dd>{hike.difficulty}</dd></div>
            <div><dt>Route</dt><dd>{hike.distanceKm} km · ↑ {hike.elevationGainM} m of climbing</dd></div>
            <div><dt>Spots</dt><dd>{hike.spotsLeft} of {hike.spotsTotal} left{hike.status !== 'open' ? ` · ${hike.status}` : ''}</dd></div>
            <div><dt>Price</dt><dd>{inr(hike.priceInr)} per spot</dd></div>
          </dl>
          {canBook ? (
            <button type="button" className="btn" onClick={() => setBookOpen(true)} disabled={hike.spotsLeft <= 0 || hike.status !== 'open'}>
              {hike.status !== 'open' ? 'This hike is closed' : hike.spotsLeft > 0 ? 'Book a spot' : 'Every spot taken'}
            </button>
          ) : user ? (
            <p className="muted">Guides lead hikes; sign in as a member to book a spot.</p>
          ) : (
            <p><Link to="/login" className="btn btn-small">Sign in to book</Link></p>
          )}
          {canCancel && (
            <p><button type="button" className="btn btn-ghost btn-small" onClick={cancelHike}>Cancel this hike</button></p>
          )}
          <p className="muted small">Booking is atomic: one claim takes the spot, so the last place on the trail can never be sold twice.</p>
        </section>

        <section className="detail-card" aria-label="Trail fit score breakdown">
          <h2>Trail Fit Score</h2>
          <ScoreGauge score={hike.score} factors={hike.factors} showFactors size="lg" />
        </section>
      </div>

      <section className="form-card" aria-labelledby="reviews-head">
        <h2 id="reviews-head">Reviews</h2>
        {reviews.length === 0 && <p className="muted">No reviews yet. Book a spot, walk the trail, then tell the next hiker how it went.</p>}
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r.id}>
              <strong>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</strong> {r.comment}
              <span className="muted"> — {r.member?.name}{r.member?.city ? `, ${r.member.city}` : ''}</span>
            </li>
          ))}
        </ul>
        {canBook && (
          <form onSubmit={submitReview} className="form-grid">
            <label>Your rating
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>)}
              </select>
            </label>
            <label>Comment<input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the hike?" /></label>
            <button type="submit" className="btn btn-ghost">Save review</button>
          </form>
        )}
      </section>

      <Modal open={bookOpen} title="Book this spot?" onClose={() => setBookOpen(false)}>
        <p>{hike.title} — {fmtDate(hike.startsAt)} at {fmtTime(hike.startsAt)}, {hike.city}.</p>
        <p><strong>{inr(hike.priceInr)}</strong> for one spot. {hike.spotsLeft} left right now.</p>
        <label className="modal-field">Note for the guide (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="First dawn hike — bringing a camera" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={confirmBook} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
