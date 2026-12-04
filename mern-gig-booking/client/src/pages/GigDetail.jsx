import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { gigsApi, applicationsApi, matchesApi, followsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal.jsx';
import SetlistBuilder from '../components/SetlistBuilder.jsx';
import { formatDate, formatRupees, formatTime } from '../api';

function FactorRows({ factors }) {
  const rows = [
    ['Genre fit', factors.genre, 'Your genres against the gig’s genre.'],
    ['Fee fit', factors.fee, 'The offered fee against your expected fee.'],
    ['Capacity fit', factors.capacity, 'Your usual crowd against the room size.'],
    ['Rating', factors.rating, 'Your average rating, scaled to 100.']
  ];
  return (
    <ul className="factor-list">
      {rows.map(([name, value, note]) => (
        <li key={name} title={note}>
          <span className="factor-name">{name}</span>
          <span className="factor-track"><span className="factor-fill" style={{ width: `${value}%` }} /></span>
          <span className="factor-num">{value}</span>
        </li>
      ))}
    </ul>
  );
}

export default function GigDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myMatch, setMyMatch] = useState(null);
  const [ranking, setRanking] = useState(null);
  const [applications, setApplications] = useState([]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [setlist, setSetlist] = useState([]);
  const [message, setMessage] = useState('');
  const [applyError, setApplyError] = useState('');
  const [applying, setApplying] = useState(false);
  const [notice, setNotice] = useState('');
  const [following, setFollowing] = useState(false);

  function load() {
    gigsApi.get(id)
      .then((g) => { setGig(g); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }

  useEffect(load, [id]);

  useEffect(() => {
    if (!gig || !user) return;
    if (user.role === 'musician') {
      matchesApi.mineForGig(gig.id || gig._id).then(setMyMatch).catch(() => {});
    }
    if (user.role === 'venue' || user.role === 'admin') {
      applicationsApi.forGig(gig.id || gig._id).then(setApplications).catch(() => {});
      matchesApi.forGig(gig.id || gig._id).then(setRanking).catch(() => {});
    }
  }, [gig, user]);

  useEffect(() => {
    function refresh() { load(); }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <div className="page"><div className="wrap"><p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Loading the gig…</p></div></div>;
  if (error || !gig) return <div className="page"><div className="wrap"><p className="alert error" role="alert">{error || 'Gig not found'}</p><Link className="btn" to="/browse">Back to the deck</Link></div></div>;

  const isOwner = user && (user.role === 'admin' || (user.role === 'venue' && gig.venue?.owner === user.id));
  const slotMinutes = gig.endMin - gig.startMin;

  async function submitApplication() {
    const total = setlist.reduce((s, song) => s + (song.durationMin || 0), 0);
    if (total > slotMinutes) {
      setApplyError(`Your set runs ${total - slotMinutes} minutes over the slot. Trim it before applying.`);
      return;
    }
    setApplying(true);
    setApplyError('');
    try {
      await applicationsApi.apply(gig.id || gig._id, { message, setlist });
      setApplyOpen(false);
      setNotice('Application sent. The venue will see your setlist and match score.');
      load();
    } catch (e) {
      setApplyError(e.message);
    } finally {
      setApplying(false);
    }
  }

  async function accept(app) {
    try {
      await applicationsApi.accept(app.id || app._id);
      setNotice(`Booked: ${app.musician?.actName || app.musician?.name} is now the act for this gig. Other pending applications were auto-rejected.`);
      load();
      applicationsApi.forGig(gig.id || gig._id).then(setApplications).catch(() => {});
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function reject(app) {
    try {
      await applicationsApi.reject(app.id || app._id);
      setNotice('Application rejected.');
      applicationsApi.forGig(gig.id || gig._id).then(setApplications).catch(() => {});
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function followVenue() {
    if (!user) { setNotice('Sign in to follow venues.'); return; }
    try {
      await followsApi.follow('venue', gig.venue?._id || gig.venue);
      setFollowing(true);
      setNotice(`Following ${gig.venue?.name}.`);
    } catch (e) {
      setNotice(e.message);
    }
  }

  return (
    <div className="page">
      <div className="wrap">
        <p><Link to="/browse">← Back to the deck</Link></p>
        {notice && <p className="alert info" role="status">{notice}</p>}
        <div className="page-head">
          <span className="kicker">{gig.genre} · {gig.city}</span>
          <h1>{gig.title}</h1>
          <p className="lede">
            <b>{gig.venue?.name}</b> · {gig.venue?.stage || gig.stage}<br />
            {formatDate(gig.date)} · {formatTime(gig.startMin)} – {formatTime(gig.endMin)} ({slotMinutes} min) · capacity {gig.capacity}
          </p>
        </div>

        <section className="panels" aria-label="Gig details">
          <div className="panel clay">
            <p className="panel-title"><span className="dot" />The slot</p>
            <p>{gig.description || 'No description from the venue yet.'}</p>
            <p><span className="gig-fee">{formatRupees(gig.feeOffered)}</span> <span className="gig-meta">offered to the act</span></p>
            <p><span className={`status-pill ${gig.status}`}>{gig.status}</span>{' '}
              {gig.bookedMusician && <span className="gig-meta">Booked act: <b>{gig.bookedMusician.actName || gig.bookedMusician.name}</b></span>}
            </p>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
              {user?.role === 'musician' && gig.status === 'open' && (
                <button type="button" className="btn primary" onClick={() => { setApplyOpen(true); setSetlist([]); setMessage(''); setApplyError(''); }}>
                  Apply with a setlist
                </button>
              )}
              <button type="button" className="btn ghost" onClick={followVenue} disabled={following}>
                {following ? '♥ Following venue' : '♥ Follow venue'}
              </button>
            </div>
          </div>

          <div className="panel clay sky">
            <p className="panel-title"><span className="dot" />Match score</p>
            {user?.role === 'musician' && myMatch ? (
              <div>
                <div className="match-score">
                  <span className="score-bug"><span className="bug-label">YOUR MATCH</span><span className={`bug-score${myMatch.score >= 75 ? ' hot' : myMatch.score >= 55 ? ' warm' : ' cool'}`}>{myMatch.score}</span></span>
                  <span className="gig-meta">out of 100 — every factor shown, nothing hidden.</span>
                </div>
                <FactorRows factors={myMatch.factors} />
                <p className="hint">Genre 35% · fee 25% · capacity 20% · rating 20%.</p>
              </div>
            ) : user?.role === 'venue' || user?.role === 'admin' ? (
              <div>
                <p>Ranked applicants for this gig, with the same transparent score:</p>
                {!ranking && <p className="gig-meta">Loading the ranking…</p>}
                {ranking && ranking.ranked.length === 0 && <p>No musicians on the platform yet.</p>}
                {ranking && ranking.ranked.slice(0, 5).map((r) => (
                  <div key={r.musician.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', borderBottom: '2px solid rgba(20,33,61,.15)', padding: '8px 0' }}>
                    <span><b>{r.musician.actName || r.musician.name}</b> <span className="gig-meta">· {(r.musician.genres || []).join(', ')}</span></span>
                    <span className="score-bug"><span className="bug-label">MATCH</span><span className="bug-score">{r.score}</span></span>
                  </div>
                ))}
              </div>
            ) : (
              <p>Sign in as a musician to see your match score for this gig — genre, fee, capacity and rating, each shown separately.</p>
            )}
          </div>
        </section>

        {isOwner && (
          <section className="clay" style={{ marginTop: '32px' }} aria-labelledby="apps-title">
            <h2 id="apps-title">Applications for this gig</h2>
            {applications.length === 0 && <p>No applications yet.</p>}
            <div className="table-wrap" style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead><tr><th>Act</th><th>Status</th><th>Setlist</th><th>Note</th><th>Actions</th></tr></thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a.id || a._id}>
                      <td><b>{a.musician?.actName || a.musician?.name}</b><br /><span className="gig-meta">{(a.musician?.genres || []).join(', ')} · {formatRupees(a.musician?.expectedFee)} expected</span></td>
                      <td><span className={`status-pill ${a.status}`}>{a.status}</span></td>
                      <td>{(a.setlist || []).length ? `${a.setlist.length} songs · ${a.setMinutes} min` : '—'}</td>
                      <td>{a.message || '—'}</td>
                      <td>
                        {a.status === 'pending' && gig.status === 'open' && (
                          <span className="row-actions">
                            <button type="button" className="btn small primary" onClick={() => accept(a)}>Accept — book them</button>
                            <button type="button" className="btn small ghost" onClick={() => reject(a)}>Reject</button>
                          </span>
                        )}
                        {a.status === 'accepted' && <span className="gig-meta">Booked act</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="hint">Accepting is atomic: exactly one musician can be booked per gig. Accepting auto-rejects the other pending applications.</p>
          </section>
        )}
      </div>

      {applyOpen && (
        <Modal title={`Apply: ${gig.title}`} onClose={() => setApplyOpen(false)}>
          <p className="gig-meta">Slot {slotMinutes} min · {formatRupees(gig.feeOffered)} offered · {gig.venue?.name}</p>
          {applyError && <p className="alert error" role="alert">{applyError}</p>}
          <h3>Your setlist</h3>
          <SetlistBuilder initial={setlist} slotMinutes={slotMinutes} onChange={setSetlist} />
          <div className="field" style={{ marginTop: '16px' }}>
            <label htmlFor="apply-message">Note to the venue (optional)</label>
            <textarea id="apply-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Why this gig fits your act…" />
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button type="button" className="btn primary" onClick={submitApplication} disabled={applying}>{applying ? 'Sending…' : 'Send application'}</button>
            <button type="button" className="btn ghost" onClick={() => setApplyOpen(false)}>Not now</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
