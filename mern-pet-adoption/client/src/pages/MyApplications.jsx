import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import PetArt from '../components/PetArt';
import Dialog from '../components/Dialog';
import { useAuth } from '../context/AuthContext';

export const STAGES = ['submitted', 'screening', 'meet_greet', 'home_check', 'approved', 'adopted'];
const STAGE_LABELS = {
  submitted: 'Submitted', screening: 'Screening', meet_greet: 'Meet & greet',
  home_check: 'Home check', approved: 'Approved', adopted: 'Adopted',
  rejected: 'Rejected', withdrawn: 'Withdrawn'
};
const NEXT_STEP = {
  submitted: 'screening', screening: 'meet_greet', meet_greet: 'home_check',
  home_check: 'approved', approved: 'adopted'
};

export default function MyApplications() {
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [noteFor, setNoteFor] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!authLoading && !user) navigate('/login'); }, [user, authLoading, navigate]);

  function load() {
    if (!token) return;
    setLoading(true);
    api.listApplications(token).then(setApps).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }
  useEffect(load, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function transition(app, to, noteText = '') {
    setBusy(true); setError(''); setOk('');
    try {
      await api.transition(token, app._id, { to, note: noteText });
      setOk(`Application moved to ${STAGE_LABELS[to]}.`);
      load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); setNoteFor(null); setNote(''); }
  }

  if (!user) return null;
  const isShelter = user.role === 'shelter' || user.role === 'admin';

  return (
    <section className="section" aria-labelledby="apps-title">
      <div className="container">
        <p className="eyebrow">{isShelter ? 'Shelter inbox' : 'My applications'}</p>
        <h1 id="apps-title">{isShelter ? 'ADOPTION PIPELINE' : 'MY APPLICATIONS'}</h1>
        <p className="lede">
          {isShelter
            ? 'Move each application through screening, meet & greet, home check and approval. Every move is validated and written to the audit trail.'
            : 'Follow your applications through screening, meet & greet, home check and approval. Withdraw any time before adoption.'}
        </p>
        {ok && <p className="status status-ok" role="status">{ok}</p>}
        {error && <p className="status status-error" role="alert">{error}</p>}
        {loading && <div className="loading-state" role="status">Loading applications…</div>}
        {!loading && !apps.length && (
          <div className="empty-state"><PetArt species="dog" size={90} /><p>No applications yet. <Link to="/browse">Browse pets</Link> to start one.</p></div>
        )}
        {apps.map((app) => {
          const stageIdx = STAGES.indexOf(app.status);
          const next = NEXT_STEP[app.status];
          return (
            <article className="app-card" key={app._id}>
              <div className="app-card-head">
                <h2 style={{ fontSize: '1.2rem' }}>
                  <Link to={`/pets/${app.pet?._id}`}>{app.pet?.name || 'Pet'}</Link>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '0.9rem', color: 'var(--muted)' }}> · {app.pet?.breed} · {app.shelter?.name}</span>
                </h2>
                <span className="pill pill-lavender">{STAGE_LABELS[app.status] || app.status}</span>
              </div>
              <p style={{ color: 'var(--cream-dim)' }}>
                Applicant: {app.adopter?.name} · Match score: {app.matchScore ?? '—'}
                {app.message && <><br />“{app.message}”</>}
              </p>
              <ol className="pipeline" aria-label={`Application stage: ${STAGE_LABELS[app.status] || app.status}`}>
                {STAGES.map((s, i) => (
                  <li key={s} className={i < stageIdx ? 'done' : i === stageIdx ? 'current' : ''} aria-current={i === stageIdx ? 'step' : undefined}>
                    {STAGE_LABELS[s]}
                  </li>
                ))}
              </ol>
              <div className="detail-actions">
                {isShelter && next && (
                  <button type="button" className="btn btn-gold btn-sm" disabled={busy} onClick={() => setNoteFor({ app, to: next })}>
                    Move to {STAGE_LABELS[next]}
                  </button>
                )}
                {isShelter && !['adopted', 'rejected', 'withdrawn'].includes(app.status) && (
                  <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setNoteFor({ app, to: 'rejected' })}>
                    Reject
                  </button>
                )}
                {!isShelter && !['adopted', 'rejected', 'withdrawn'].includes(app.status) && (
                  <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => transition(app, 'withdrawn', 'Withdrawn by adopter')}>
                    Withdraw application
                  </button>
                )}
              </div>
              {(app.audit || []).length > 0 && (
                <details>
                  <summary>Audit trail ({app.audit.length} entries)</summary>
                  <ul className="audit-list">
                    {app.audit.map((a, i) => (
                      <li key={i}>
                        <strong>{a.from ? `${STAGE_LABELS[a.from] || a.from} → ` : ''}{STAGE_LABELS[a.to] || a.to}</strong>
                        {a.note ? ` — ${a.note}` : ''} <time>{new Date(a.at).toLocaleString()}</time>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </article>
          );
        })}
      </div>

      <Dialog open={!!noteFor} title={noteFor ? `Move to ${STAGE_LABELS[noteFor.to]}` : ''} onClose={() => setNoteFor(null)}>
        <form onSubmit={(e) => { e.preventDefault(); transition(noteFor.app, noteFor.to, note); }}>
          <div className="field">
            <label htmlFor="transition-note">Note for the audit trail (optional)</label>
            <input id="transition-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Phone screen passed" />
          </div>
          <div className="detail-actions">
            <button type="submit" className="btn btn-gold" disabled={busy}>{busy ? 'Moving…' : 'Confirm move'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setNoteFor(null)}>Cancel</button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
