import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { claimsApi, exchangesApi, fmtDate, inr, reviewsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

export default function ExchangeDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [exchange, setExchange] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [claimOpen, setClaimOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(() => {
    exchangesApi.get(id).then((d) => setExchange(d.exchange)).catch((e) => setError(e.message));
    reviewsApi.forExchange(id).then((d) => setReviews(d.reviews)).catch(() => {});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function claim(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = await claimsApi.create({ exchangeId: id, note });
      setClaimOpen(false);
      setNotice(`Slot claimed — ${d.slotsLeft} left in “${exchange.title}”. Your card is in My postcards.`);
      load();
    } catch (err) { setError(err.message); setClaimOpen(false); }
    finally { setBusy(false); }
  }

  async function review(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await reviewsApi.create({ exchangeId: id, rating: Number(rating), comment });
      setNotice(`Review saved. Host rating is now ${d.hostRating.avg} from ${d.hostRating.count}.`);
      setComment('');
      load();
    } catch (err) { setError(err.message); }
  }

  if (!exchange && !error) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted" role="status">Fetching the card…</p></main>;
  if (!exchange) return <main id="main" className="wrap page" tabIndex={-1}><p className="alert" role="alert">{error}</p><p><Link to="/exchanges">Back to exchanges</Link></p></main>;

  const isHost = user && exchange.host && String(user.id) === String(exchange.host.id);
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker">{exchange.theme} · {exchange.region} · {exchange.language}</p>
      <h1>{exchange.title}</h1>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="detail-grid">
        <article className="paper-card detail-main">
          <span className="tape" aria-hidden="true" />
          <p className="lede">{exchange.description}</p>
          <dl className="detail-facts">
            <div><dt>Host</dt><dd>{exchange.host?.name}{exchange.host?.city ? ` · ${exchange.host.city}` : ''}</dd></div>
            <div><dt>Slots</dt><dd>{exchange.slotsLeft} of {exchange.slotsTotal} left</dd></div>
            <div><dt>Postage</dt><dd>{inr(exchange.postageInr)}</dd></div>
            <div><dt>Closes</dt><dd>{fmtDate(exchange.closesAt)}</dd></div>
            <div><dt>Status</dt><dd>{exchange.status}</dd></div>
          </dl>
          {user?.role === 'member' && exchange.status === 'open' && exchange.slotsLeft > 0 && (
            <button type="button" className="btn" onClick={() => setClaimOpen(true)}>Claim a slot</button>
          )}
          {user?.role === 'member' && exchange.slotsLeft === 0 && <p className="muted">Every slot is taken.</p>}
          {!user && <p><Link className="btn" to="/login">Sign in to claim a slot</Link></p>}
          {isHost && <p className="muted">This is your exchange — watch claims arrive in My postcards.</p>}
        </article>
        <aside className="paper-card detail-score">
          <h2>Match score, in the open</h2>
          <ScoreGauge score={exchange.score} factors={exchange.factors} showFactors />
          <p className="muted">Five factors, points shown, sum checked. Sign in and the personal factors use your profile.</p>
        </aside>
      </div>

      <section className="reviews" aria-label="Reviews">
        <h2>Reviews</h2>
        {reviews.length === 0 && <p className="muted">No reviews yet — the first delivered card can leave one.</p>}
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r.id} className="paper-card">
              <p><strong>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</strong> — {r.member?.name}{r.member?.city ? `, ${r.member.city}` : ''}</p>
              <p>{r.comment}</p>
            </li>
          ))}
        </ul>
        {user?.role === 'member' && (
          <form className="form paper-card" onSubmit={review}>
            <h3>Review this exchange</h3>
            <label>Rating
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n === 1 ? '' : 's'}</option>)}
              </select>
            </label>
            <label>Comment<textarea rows="2" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the prompt, the host, the reply?" /></label>
            <button type="submit" className="btn btn-small">Save review</button>
          </form>
        )}
      </section>

      <Modal open={claimOpen} title={`Claim a slot — ${exchange.title}`} onClose={() => setClaimOpen(false)}>
        <form onSubmit={claim} className="form">
          <p>One slot, held for you alone. Postage is {inr(exchange.postageInr)}; {exchange.slotsLeft} slot{exchange.slotsLeft === 1 ? '' : 's'} left. If someone else takes the last one first, the server will say so plainly.</p>
          <label>What will you send? (optional)
            <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. The old gate at dusk, drawn in ink" />
          </label>
          <div className="form-row">
            <button type="submit" className="btn" disabled={busy}>{busy ? 'Claiming…' : 'Confirm claim'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setClaimOpen(false)}>Not yet</button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
