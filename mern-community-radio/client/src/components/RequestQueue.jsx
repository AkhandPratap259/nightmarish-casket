import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { requestsApi } from '../api';

// The live request queue: listeners request and vote, presenters work the
// queue. Order is votes desc, then age — decided by the server.
export default function RequestQueue({ stationId, queue, played, onChanged, canPresent }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ title: '', artist: '', genre: 'Film music', dedication: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setNotice('');
    if (!user) { setError('Sign in to request a song.'); return; }
    setBusy(true);
    try {
      await requestsApi.create({ station: stationId, ...form });
      setForm({ title: '', artist: '', genre: 'Film music', dedication: '' });
      setNotice('Request logged — it is in the queue.');
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  async function vote(id) {
    if (!user) { setError('Sign in to vote.'); return; }
    try { await requestsApi.vote(id); onChanged(); }
    catch (err) { setError(err.message); }
  }

  async function setStatus(id, status) {
    try { await requestsApi.setStatus(id, status); onChanged(); }
    catch (err) { setError(err.message); }
  }

  return (
    <section className="queue" aria-labelledby="queue-heading">
      <div className="section-head">
        <h2 id="queue-heading">The request line</h2>
        <p>Listeners vote the queue into order — the most-voted song plays next.</p>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {notice && <p className="alert alert-ok" role="status">{notice}</p>}

      <form className="request-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="req-title">Song title</label>
          <input id="req-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={120} placeholder="e.g. Chaiyya Chaiyya" />
        </div>
        <div className="field">
          <label htmlFor="req-artist">Artist</label>
          <input id="req-artist" value={form.artist} onChange={(e) => setForm({ ...form, artist: e.target.value })} required maxLength={120} placeholder="e.g. A. R. Rahman" />
        </div>
        <div className="field">
          <label htmlFor="req-genre">Genre</label>
          <select id="req-genre" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
            {['Film music', 'Folk', 'Classical', 'Sufi', 'Rock', 'Pop', 'Jazz', 'Mixed'].map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div className="field field-wide">
          <label htmlFor="req-dedication">Dedication <span className="optional">(optional)</span></label>
          <input id="req-dedication" value={form.dedication} onChange={(e) => setForm({ ...form, dedication: e.target.value })} maxLength={280} placeholder="Who is this for?" />
        </div>
        <button className="btn btn-solid" type="submit" disabled={busy}>{busy ? 'Logging…' : 'Request this song'}</button>
      </form>

      {queue.length === 0 ? (
        <p className="empty-note">The queue is empty — be the first to request a song.</p>
      ) : (
        <ol className="queue-list">
          {queue.map((r, i) => {
            const voted = user && r.votes.includes(user.id);
            return (
              <li className="queue-item" key={r._id}>
                <span className="queue-rank" aria-label={`Rank ${i + 1}`}>{String(i + 1).padStart(2, '0')}</span>
                <div className="queue-main">
                  <strong>{r.title}</strong> <span className="queue-artist">— {r.artist}</span>
                  <span className="queue-meta">{r.genre} · requested by {r.requesterName}</span>
                  {r.dedication && <span className="queue-dedication">“{r.dedication}”</span>}
                </div>
                <div className="queue-actions">
                  <button
                    className={`btn btn-vote ${voted ? 'voted' : ''}`}
                    onClick={() => vote(r._id)}
                    aria-pressed={!!voted}
                    aria-label={voted ? `Remove your vote for ${r.title}` : `Vote for ${r.title}`}
                  >
                    ▲ {r.votes.length}
                  </button>
                  {canPresent && (
                    <>
                      <button className="btn btn-ghost btn-small" onClick={() => setStatus(r._id, 'played')}>Played ✓</button>
                      <button className="btn btn-ghost btn-small" onClick={() => setStatus(r._id, 'declined')}>Decline</button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {played.length > 0 && (
        <details className="played-log">
          <summary>Played &amp; declined ({played.length})</summary>
          <ul>
            {played.map((r) => (
              <li key={r._id}>
                <strong>{r.title}</strong> — {r.artist} · {r.status}
                {r.playedAt && ` · played ${new Date(r.playedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
