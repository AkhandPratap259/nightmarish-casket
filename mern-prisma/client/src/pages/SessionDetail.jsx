import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { sessionsApi, bookingsApi, reviewsApi, inr, fmtDate, fmtTime } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import Modal from '../components/Modal.jsx';
import { useAuth } from '../App.jsx';

export default function SessionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [session, setSession] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    sessionsApi.get(id).then((d) => setSession(d.session)).catch((e) => setError(e.message));
    reviewsApi.forSession(id).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function confirmBook() {
    setBusy(true); setError('');
    try {
      const d = await bookingsApi.create({ sessionId: id, note });
      setNotice(`Station booked — ${d.stationsLeft} left. Your piece is on the pipeline.`);
      setBookOpen(false);
      load();
    } catch (e) { setError(e.message); setBookOpen(false); }
    finally { setBusy(false); }
  }

  async function submitReview(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await reviewsApi.create({ sessionId: id, rating: Number(rating), comment });
      setNotice(`Review saved. Instructor rating is now ${d.hostRating.avg.toFixed(1)} from ${d.hostRating.count}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!session && !error) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Gathering the session…</p></main>;
  if (!session) return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Session not found</h1>
      <p className="error" role="alert">{error}</p>
      <Link to="/sessions" className="btn btn-small">Back to sessions</Link>
    </main>
  );

  const canBook = user && (user.role === 'member' || user.role === 'admin');

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">{session.technique} · {session.city}</p>
      <h1>{session.title}</h1>
      <p className="lede">{session.description}</p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="detail-grid">
        <section className="glass-card detail-card" aria-label="Session details">
          <dl className="detail-list">
            <div><dt>Instructor</dt><dd>{session.host?.name}{session.host?.ratingCount ? ` · ★ ${session.host.ratingAvg.toFixed(1)} (${session.host.ratingCount} reviews)` : ' · new instructor'}</dd></div>
            <div><dt>When</dt><dd>{fmtDate(session.startsAt)} at {fmtTime(session.startsAt)} · {session.durationMins} minutes</dd></div>
            <div><dt>Level</dt><dd>{session.level}</dd></div>
            <div><dt>Palette</dt><dd><span className="palette-row">{(session.palette || []).map((c) => <span key={c} className={`swatch sw-${c}`} title={c} aria-label={c} />)}</span> {(session.palette || []).join(' · ')}</dd></div>
            <div><dt>Stations</dt><dd>{session.stationsLeft} of {session.stationsTotal} left</dd></div>
            <div><dt>Price</dt><dd>{inr(session.priceInr)} per station</dd></div>
          </dl>
          {canBook ? (
            <button type="button" className="btn" onClick={() => setBookOpen(true)} disabled={session.stationsLeft <= 0}>
              {session.stationsLeft > 0 ? 'Book a station' : 'Every station taken'}
            </button>
          ) : user ? (
            <p className="muted">Instructors run sessions; sign in as a member to book a station.</p>
          ) : (
            <p><Link to="/login" className="btn btn-small">Sign in to book</Link></p>
          )}
          <p className="muted small">Booking is atomic: one claim takes the station, so the last torch can never be sold twice.</p>
        </section>

        <section className="glass-card detail-card" aria-label="Studio fit score breakdown">
          <h2>Studio Fit Score</h2>
          <ScoreGauge score={session.score} factors={session.factors} showFactors size="lg" />
        </section>
      </div>

      <section className="glass-card form-card" aria-labelledby="reviews-head">
        <h2 id="reviews-head">Reviews</h2>
        {reviews.length === 0 && <p className="muted">No reviews yet. Book a station, shape a piece, then tell the studio how it went.</p>}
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
            <label>Comment<input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the session?" /></label>
            <button type="submit" className="btn btn-ghost">Save review</button>
          </form>
        )}
      </section>

      <Modal open={bookOpen} title="Book this station?" onClose={() => setBookOpen(false)}>
        <p>{session.title} — {fmtDate(session.startsAt)} at {fmtTime(session.startsAt)}, {session.city}.</p>
        <p><strong>{inr(session.priceInr)}</strong> for one station. {session.stationsLeft} left right now.</p>
        <label className="modal-field">Note for the instructor (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Teal base with amber dots, please" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={confirmBook} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
        </div>
      </Modal>
    </main>
  );
}
