import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { exchangesApi, reviewsApi } from '../api';
import { useAuth } from '../context/AuthContext';

const STEPS = ['proposed', 'confirmed', 'completed'];

function StatusSteps({ status }) {
  if (status === 'cancelled') {
    return <div className="status-steps"><span className="status-step" style={{ background: '#ffe9ea' }}>Cancelled — any held credits were returned</span></div>;
  }
  return (
    <div className="status-steps" aria-label={`Status: ${status}`}>
      {STEPS.map((s, i) => {
        const current = STEPS.indexOf(status);
        const cls = i < current ? 'done' : i === current ? 'now' : '';
        const label = s === 'proposed' ? 'Proposed' : s === 'confirmed' ? 'Confirmed · credits held' : 'Completed · credits moved';
        return <span key={s} className={`status-step ${cls}`}>{label}</span>;
      })}
    </div>
  );
}

export default function Exchanges() {
  const { user } = useAuth();
  const [exchanges, setExchanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reviewFor, setReviewFor] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  const load = useCallback(() => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    exchangesApi.mine()
      .then((d) => { setExchanges(d.exchanges); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onUpdate = () => load();
    window.addEventListener('hive:update', onUpdate);
    return () => window.removeEventListener('hive:update', onUpdate);
  }, [load]);

  async function act(id, fn, msg) {
    setError('');
    try {
      await fn(id);
      setNotice(msg);
      load();
    } catch (e) { setError(e.message); }
  }

  async function submitReview(e) {
    e.preventDefault();
    setReviewError('');
    try {
      await reviewsApi.create({ exchangeId: reviewFor._id, rating, comment });
      setReviewFor(null);
      setComment('');
      setNotice('Review posted — thank you for rating your neighbour.');
      load();
    } catch (err) { setReviewError(err.message); }
  }

  if (!user) {
    return (
      <div className="wrap page">
        <div className="page-head"><h1>My exchanges</h1></div>
        <div className="empty">
          <h3>Sign in to see your exchanges</h3>
          <p>Your proposed, confirmed and completed swaps live here.</p>
          <Link className="btn btn-primary" to="/login">Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>My exchanges</h1>
        <p className="lede">Proposed → confirmed (credits held in escrow) → completed (credits move). Cancel any time before completion and the hold is returned.</p>
      </div>
      {notice && <p className="banner banner-success" role="status">{notice}</p>}
      {error && <p className="banner banner-error" role="alert">{error}</p>}

      {loading ? (
        <div className="list-grid"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
      ) : exchanges.length === 0 ? (
        <div className="empty">
          <h3>No exchanges yet</h3>
          <p>Book an offer or answer a request — your swaps will appear here with their credit trail.</p>
          <Link className="btn btn-primary" to="/offers">Browse offers</Link>
        </div>
      ) : (
        <div className="list-grid">
          {exchanges.map((ex) => {
            const iAmProvider = String(ex.provider?._id || ex.provider) === user.id;
            const other = iAmProvider ? ex.requester : ex.provider;
            const title = ex.offer?.title || ex.request?.title || 'Exchange';
            const category = ex.offer?.category || ex.request?.category || '';
            return (
              <article className="card" key={ex._id}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="chip chip-pink">{category}</span>
                  <span className="chip">{iAmProvider ? 'You help' : 'You receive'}</span>
                  <span className="chip chip-lime">{ex.hours}h</span>
                </div>
                <h3 style={{ marginTop: 10 }}>{title}</h3>
                <div className="provider-line">
                  <span className="avatar" aria-hidden="true">{(other?.name || '?')[0]}</span>
                  <div>
                    <b>{other?.name}</b>
                    <div className="meta">
                      {ex.scheduledAt ? new Date(ex.scheduledAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'No date set yet'}
                    </div>
                  </div>
                </div>
                <StatusSteps status={ex.status} />
                {ex.notes && <p style={{ color: 'var(--ink-soft)' }}>“{ex.notes}”</p>}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                  {ex.status === 'proposed' && iAmProvider && (
                    <button className="btn btn-sm btn-primary" type="button"
                      onClick={() => act(ex._id, exchangesApi.confirm, 'Confirmed — the requester’s credits are now held in escrow.')}>
                      Confirm &amp; hold credits
                    </button>
                  )}
                  {ex.status === 'confirmed' && (
                    <button className="btn btn-sm btn-lime" type="button"
                      onClick={() => act(ex._id, exchangesApi.complete, 'Completed — the held credits moved to the helper.')}>
                      Mark complete
                    </button>
                  )}
                  {['proposed', 'confirmed'].includes(ex.status) && (
                    <button className="btn btn-sm btn-ghost" type="button"
                      onClick={() => act(ex._id, exchangesApi.cancel, 'Cancelled — any held credits were returned to the requester.')}>
                      Cancel
                    </button>
                  )}
                  {ex.status === 'completed' && (
                    <button className="btn btn-sm btn-dark" type="button" onClick={() => { setReviewFor(ex); setRating(5); setComment(''); setReviewError(''); }}>
                      Rate {other?.name?.split(' ')[0]}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {reviewFor && (
        <div className="dialog-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setReviewFor(null); }}
          onKeyDown={(e) => { if (e.key === 'Escape') setReviewFor(null); }}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="review-title">
            <div className="dialog-head">
              <h2 id="review-title">Rate this exchange</h2>
              <button className="icon-btn" type="button" onClick={() => setReviewFor(null)} aria-label="Close dialog">✕</button>
            </div>
            <form onSubmit={submitReview}>
              {reviewError && <p className="banner banner-error" role="alert">{reviewError}</p>}
              <div className="field">
                <label htmlFor="rv-rating">Rating</label>
                <select id="rv-rating" className="input" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} — {['', 'Poor', 'Okay', 'Good', 'Great', 'Excellent'][n]}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="rv-comment">What went well? (optional)</label>
                <textarea id="rv-comment" className="input" value={comment} onChange={(e) => setComment(e.target.value)} />
              </div>
              <button className="btn btn-primary btn-block" type="submit">Post review</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
