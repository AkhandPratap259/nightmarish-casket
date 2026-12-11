import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { claimsApi, fmtDate, inr, NEXT_LABEL, STATUS_LABELS, STATUS_ORDER } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';

export default function Claims() {
  const { user } = useAuth();
  const [claims, setClaims] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const dragRef = useRef(null);

  const load = useCallback(() => {
    claimsApi.list()
      .then((d) => { setClaims(d.claims); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function advance(claim) {
    setError(''); setNotice('');
    try {
      const d = await claimsApi.advance(claim.id);
      setNotice(`“${claim.exchange.title}” is now ${STATUS_LABELS[d.status]}.`);
      load();
    } catch (e) { setError(e.message); }
  }

  async function cancel() {
    if (!cancelTarget) return;
    try {
      await claimsApi.cancel(cancelTarget.id);
      setNotice('Claim cancelled — the slot went back to the exchange.');
      setCancelTarget(null);
      load();
    } catch (e) { setError(e.message); setCancelTarget(null); }
  }

  function canAdvance(claim) {
    if (!NEXT_LABEL[claim.status]) return false;
    if (user.role === 'admin') return true;
    if (claim.status === 'posted') return user.role === 'host';
    return user.role === 'member';
  }

  // Swipe right on a card to advance it (touch + pointer), button does the same.
  function onPointerDown(claim) {
    return (e) => { dragRef.current = { id: claim.id, x: e.clientX }; };
  }
  function onPointerUp(claim) {
    return (e) => {
      const start = dragRef.current;
      dragRef.current = null;
      if (start && start.id === claim.id && e.clientX - start.x > 70 && canAdvance(claim)) advance(claim);
    };
  }

  const active = claims.filter((c) => c.status !== 'cancelled');
  const cancelled = claims.filter((c) => c.status === 'cancelled');

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker">{user.role === 'host' ? 'Cards coming to your exchanges' : 'Your postal pipeline'}</p>
      <h1>My postcards</h1>
      <p className="lede">Claimed → written → posted → delivered. Swipe a card right, or use its button — both take the same mechanical step.</p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      {loading && <p className="muted" role="status">Opening the postbag…</p>}
      {!loading && active.length === 0 && (
        <div className="empty paper-card"><h2>Nothing in the postbag</h2><p><Link to="/exchanges">Browse open exchanges</Link> and claim your first slot.</p></div>
      )}
      <div className="pipeline">
        {STATUS_ORDER.map((status) => (
          <section key={status} className="lane" aria-label={STATUS_LABELS[status]}>
            <h2>{STATUS_LABELS[status]} <span className="lane-count">{active.filter((c) => c.status === status).length}</span></h2>
            {active.filter((c) => c.status === status).map((claim) => (
              <article key={claim.id} className="paper-card claim-card"
                onPointerDown={onPointerDown(claim)} onPointerUp={onPointerUp(claim)}>
                <p className="card-kicker">{claim.exchange?.theme}</p>
                <h3>{claim.exchange ? <Link to={`/exchanges/${claim.exchange.id}`}>{claim.exchange.title}</Link> : 'Exchange'}</h3>
                <p className="card-meta">
                  {user.role === 'host' ? `From ${claim.member?.name}` : `Host ${claim.exchange?.host?.name || ''}`}
                  {' · '}{inr(claim.totalInr)} · claimed {fmtDate(claim.createdAt)}
                </p>
                {claim.note && <p className="claim-note">“{claim.note}”</p>}
                <div className="claim-actions">
                  {canAdvance(claim) && (
                    <button type="button" className="btn btn-small" onClick={() => advance(claim)}>{NEXT_LABEL[claim.status]}</button>
                  )}
                  {claim.status !== 'delivered' && (
                    <button type="button" className="btn btn-ghost btn-small" onClick={() => setCancelTarget(claim)}>Cancel claim</button>
                  )}
                  {claim.status === 'delivered' && <span className="seal-chip" aria-label="Delivered">印 delivered</span>}
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>
      {cancelled.length > 0 && <p className="muted">{cancelled.length} cancelled claim{cancelled.length === 1 ? '' : 's'} — slots returned to their exchanges.</p>}
      <Modal open={Boolean(cancelTarget)} title="Cancel this claim?" onClose={() => setCancelTarget(null)}>
        <p>The slot goes back to “{cancelTarget?.exchange?.title}” for another member. This cannot be undone.</p>
        <div className="form-row">
          <button type="button" className="btn" onClick={cancel}>Yes, cancel claim</button>
          <button type="button" className="btn btn-ghost" onClick={() => setCancelTarget(null)}>Keep it</button>
        </div>
      </Modal>
    </main>
  );
}
