import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import PetArt from '../components/PetArt';
import { useAuth } from '../context/AuthContext';

export default function Foster() {
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!authLoading && !user) navigate('/login'); }, [user, authLoading, navigate]);

  function load() {
    if (!token) return;
    setLoading(true);
    api.listFoster(token).then(setList).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }
  useEffect(load, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function decide(fr, decision) {
    setBusy(true); setError(''); setOk('');
    try {
      await api.fosterDecision(token, fr._id, decision);
      setOk(`Foster request ${decision}.`);
      load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function complete(fr) {
    setBusy(true); setError('');
    try { await api.fosterComplete(token, fr._id); setOk('Foster stay completed.'); load(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  if (!user) return null;
  const isShelter = user.role === 'shelter' || user.role === 'admin';
  const fmt = (d) => new Date(d).toLocaleDateString();

  return (
    <section className="section" aria-labelledby="foster-title">
      <div className="container">
        <p className="eyebrow">Foster care</p>
        <h1 id="foster-title">FOSTER, DON'T WAIT</h1>
        <p className="lede">
          {isShelter
            ? 'Review foster requests for your shelter. Approving a stay marks the pet as fostered for those dates; overlapping approved stays are blocked.'
            : 'Foster a pet for a short stay — a holiday, a recovery, a trial run. Pick dates on a pet page; the shelter approves the request.'}
        </p>
        {ok && <p className="status status-ok" role="status">{ok}</p>}
        {error && <p className="status status-error" role="alert">{error}</p>}
        {loading && <div className="loading-state" role="status">Loading foster requests…</div>}
        {!loading && !list.length && (
          <div className="empty-state"><PetArt species="rabbit" size={90} /><p>No foster requests yet. Find a pet on the <Link to="/browse">browse page</Link> and request a stay.</p></div>
        )}
        {list.map((fr) => (
          <article className="app-card" key={fr._id}>
            <div className="app-card-head">
              <h2 style={{ fontSize: '1.2rem' }}>
                <Link to={`/pets/${fr.pet?._id}`}>{fr.pet?.name || 'Pet'}</Link>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '0.9rem', color: 'var(--muted)' }}> · {fr.pet?.breed} · {fr.shelter?.name}</span>
              </h2>
              <span className="pill pill-peach">{fr.status}</span>
            </div>
            <p style={{ color: 'var(--cream-dim)' }}>
              {fmt(fr.startDate)} → {fmt(fr.endDate)} · Foster parent: {fr.adopter?.name}
              {fr.message && <><br />“{fr.message}”</>}
            </p>
            <div className="detail-actions">
              {isShelter && fr.status === 'pending' && (
                <>
                  <button type="button" className="btn btn-gold btn-sm" disabled={busy} onClick={() => decide(fr, 'approved')}>Approve</button>
                  <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => decide(fr, 'rejected')}>Reject</button>
                </>
              )}
              {isShelter && fr.status === 'approved' && (
                <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => complete(fr)}>Mark stay complete</button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
