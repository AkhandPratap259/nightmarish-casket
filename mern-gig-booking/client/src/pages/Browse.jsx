import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { gigsApi, applicationsApi, matchesApi, followsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import GigDeck from '../components/GigDeck.jsx';
import SetlistBuilder from '../components/SetlistBuilder.jsx';
import Modal from '../components/Modal.jsx';
import Reveal from '../components/Reveal.jsx';
import { formatDate, formatRupees, formatTime } from '../api';

const GENRES = ['', 'Indie Rock', 'Acoustic', 'Soul', 'Blues', 'Electronic', 'Fusion', 'Folk', 'Jazz', 'R&B'];
const CITIES = ['', 'Mumbai', 'Bengaluru', 'Delhi', 'Pune', 'Ahmedabad'];

export default function Browse() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [genre, setGenre] = useState('');
  const [city, setCity] = useState('');
  const [matchByGig, setMatchByGig] = useState({});
  const [applyGig, setApplyGig] = useState(null);
  const [setlist, setSetlist] = useState([]);
  const [message, setMessage] = useState('');
  const [applyError, setApplyError] = useState('');
  const [applying, setApplying] = useState(false);
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState([]);

  function load() {
    setLoading(true);
    gigsApi.list({ status: 'open', genre, city })
      .then((g) => {
        setGigs(g);
        setLoading(false);
      })
      .catch((e) => { setError(e.message); setLoading(false); });
  }

  useEffect(load, [genre, city]);

  useEffect(() => {
    function refresh() { load(); }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genre, city]);

  // Match scores for the signed-in musician, per gig.
  useEffect(() => {
    if (!user || user.role !== 'musician' || gigs.length === 0) return;
    let cancelled = false;
    Promise.all(gigs.map((g) =>
      matchesApi.mineForGig(g.id || g._id)
        .then((m) => [g.id || g._id, m])
        .catch(() => null)
    )).then((pairs) => {
      if (cancelled) return;
      const map = {};
      for (const p of pairs) if (p) map[p[0]] = p[1];
      setMatchByGig(map);
    });
    return () => { cancelled = true; };
  }, [gigs, user]);

  function handleApply(gig) {
    if (!user) { navigate('/login'); return; }
    if (user.role !== 'musician') {
      setNotice('Only musician accounts can apply to gigs. Sign in with the demo musician account to try it.');
      return;
    }
    setApplyGig(gig);
    setSetlist([]);
    setMessage('');
    setApplyError('');
  }

  async function submitApplication() {
    if (!applyGig) return;
    const total = setlist.reduce((s, song) => s + (song.durationMin || 0), 0);
    const slot = applyGig.endMin - applyGig.startMin;
    if (total > slot) {
      setApplyError(`Your set runs ${total - slot} minutes over the slot. Trim it before applying — venues see the fit check.`);
      return;
    }
    setApplying(true);
    setApplyError('');
    try {
      await applicationsApi.apply(applyGig.id || applyGig._id, { message, setlist });
      setApplyGig(null);
      setNotice(`Application sent for “${applyGig.title}”. The venue will see your setlist and match score.`);
      load();
    } catch (e) {
      setApplyError(e.message);
    } finally {
      setApplying(false);
    }
  }

  function handlePass(gig) {
    setNotice(`Passed on “${gig.title}”. It stays on the board — you can open it from the list below.`);
  }

  function handleSave(gig) {
    const id = gig.id || gig._id;
    if (!saved.includes(id)) setSaved((s) => [...s, id]);
    setNotice(`Saved “${gig.title}” to your shortlist.`);
  }

  async function handleFollowVenue(gig) {
    if (!user) { navigate('/login'); return; }
    try {
      await followsApi.follow('venue', gig.venue?._id || gig.venue);
      setNotice(`Following ${gig.venue?.name || 'the venue'} — new slots will show on your Followed page.`);
    } catch (e) {
      setNotice(e.message);
    }
  }

  const deckGigs = useMemo(() => gigs.filter((g) => g.status === 'open'), [gigs]);

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="kicker">The deck · Swipe to book</span>
          <h1>Browse gigs</h1>
          <p className="lede">Open slots, dealt as a card deck. Swipe right to apply with a setlist, left to pass. Your match score rides on every card like a score bug.</p>
        </div>

        {notice && <p className="alert info" role="status">{notice}</p>}

        <form className="clay" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'end', marginBottom: '24px', padding: '16px 20px' }} onSubmit={(e) => e.preventDefault()}>
          <div className="field" style={{ marginBottom: 0, minWidth: '180px', flex: 1 }}>
            <label htmlFor="genre">Genre</label>
            <select id="genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
              {GENRES.map((g) => <option key={g} value={g}>{g || 'All genres'}</option>)}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0, minWidth: '180px', flex: 1 }}>
            <label htmlFor="city">City</label>
            <select id="city" value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => <option key={c} value={c}>{c || 'All cities'}</option>)}
            </select>
          </div>
          <p className="gig-meta" style={{ margin: 0 }} aria-live="polite">{deckGigs.length} open slot{deckGigs.length === 1 ? '' : 's'}</p>
        </form>

        {loading && <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Dealing the deck…</p>}
        {error && <p className="alert error" role="alert">{error}</p>}
        {!loading && !error && (
          <GigDeck
            gigs={deckGigs}
            matchByGig={matchByGig}
            onApply={handleApply}
            onPass={handlePass}
            onSave={handleSave}
            onFollowVenue={handleFollowVenue}
          />
        )}

        {!loading && !error && deckGigs.length > 0 && (
          <Reveal>
            <section style={{ marginTop: '48px' }} aria-labelledby="all-title">
              <h2 id="all-title">All open slots</h2>
              <div className="gig-grid">
                {deckGigs.map((g) => {
                  const match = matchByGig[g.id || g._id];
                  return (
                    <article key={g.id || g._id} className="clay gig-card">
                      <span className="gig-genre">{g.genre}</span>
                      <h3><Link to={`/gigs/${g.id || g._id}`}>{g.title}</Link></h3>
                      <p className="gig-meta"><b>{g.venue?.name}</b> · {g.venue?.stage || g.stage}<br />{formatDate(g.date)} · {formatTime(g.startMin)} – {formatTime(g.endMin)} · {g.city}</p>
                      <p className="gig-meta">{g.description}</p>
                      <div className="card-foot">
                        <span className="gig-fee">{formatRupees(g.feeOffered)}</span>
                        {match && (
                          <span className="score-bug"><span className="bug-label">MATCH</span><span className={`bug-score${match.score >= 75 ? ' hot' : match.score >= 55 ? ' warm' : ' cool'}`}>{match.score}</span></span>
                        )}
                      </div>
                      <div className="card-foot">
                        <Link className="btn small ink" to={`/gigs/${g.id || g._id}`}>Details</Link>
                        {user?.role === 'musician' && <button type="button" className="btn small primary" onClick={() => handleApply(g)}>Apply</button>}
                        {saved.includes(g.id || g._id) && <span className="status-pill accepted">★ Saved</span>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </Reveal>
        )}
      </div>

      {applyGig && (
        <Modal title={`Apply: ${applyGig.title}`} onClose={() => setApplyGig(null)}>
          <p className="gig-meta">
            {applyGig.venue?.name} · {formatDate(applyGig.date)} · {formatTime(applyGig.startMin)} – {formatTime(applyGig.endMin)} · slot {applyGig.endMin - applyGig.startMin} min · {formatRupees(applyGig.feeOffered)} offered
          </p>
          {applyError && <p className="alert error" role="alert">{applyError}</p>}
          <h3>Your setlist</h3>
          <SetlistBuilder initial={setlist} slotMinutes={applyGig.endMin - applyGig.startMin} onChange={setSetlist} />
          <div className="field" style={{ marginTop: '16px' }}>
            <label htmlFor="apply-message">Note to the venue (optional)</label>
            <textarea id="apply-message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Why this gig fits your act…" />
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button type="button" className="btn primary" onClick={submitApplication} disabled={applying}>
              {applying ? 'Sending…' : 'Send application'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setApplyGig(null)}>Not now</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
