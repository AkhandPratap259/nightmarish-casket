import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { gigsApi, applicationsApi, matchesApi } from '../api';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal.jsx';
import { formatDate, formatRupees, formatTime } from '../api';

const GENRES = ['Indie Rock', 'Acoustic', 'Soul', 'Blues', 'Electronic', 'Fusion', 'Folk', 'Jazz', 'R&B'];

function toMin(t) {
  const [h, m] = (t || '19:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

export default function VenueDesk() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [venues, setVenues] = useState([]);
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [appsByGig, setAppsByGig] = useState({});
  const [rankByGig, setRankByGig] = useState({});
  const [showGigForm, setShowGigForm] = useState(params.get('new') === '1');
  const [showVenueForm, setShowVenueForm] = useState(false);
  const [gigForm, setGigForm] = useState({ title: '', venueId: '', date: '', start: '19:00', end: '22:00', genre: 'Indie Rock', feeOffered: '', capacity: '', description: '' });
  const [venueForm, setVenueForm] = useState({ name: '', city: '', address: '', capacity: '', stage: 'Main Stage', description: '' });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    let fetchedVenues = [];
    gigsApi.myVenues()
      .then((v) => {
        fetchedVenues = v;
        setVenues(v);
        if (v.length > 0 && !gigForm.venueId) setGigForm((f) => ({ ...f, venueId: v[0].id || v[0]._id }));
        return gigsApi.list({});
      })
      .then((g) => {
        const mine = g.filter((gig) => fetchedVenues.some((v) => String(v.id || v._id) === String(gig.venue?._id || gig.venue)));
        setGigs(mine);
        setLoading(false);
        return mine;
      })
      .then((mine) => {
        for (const gig of mine) {
          const id = gig.id || gig._id;
          applicationsApi.forGig(id).then((a) => setAppsByGig((m) => ({ ...m, [id]: a }))).catch(() => {});
          matchesApi.forGig(id).then((r) => setRankByGig((m) => ({ ...m, [id]: r }))).catch(() => {});
        }
      })
      .catch((e) => { setError(e.message); setLoading(false); });
  }

  useEffect(load, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps

  useEffect(() => {
    function refresh() { load(); }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return <div className="page"><div className="wrap"><p className="alert info">Sign in as a venue to open the desk.</p><Link className="btn primary" to="/login">Sign in</Link></div></div>;
  if (user.role !== 'venue' && user.role !== 'admin') return <div className="page"><div className="wrap"><p className="alert info">The venue desk is for venue accounts. Musicians manage applications from My gigs.</p><Link className="btn" to="/browse">Browse the deck</Link></div></div>;

  function setG(key, value) { setGigForm((f) => ({ ...f, [key]: value })); }
  function setV(key, value) { setVenueForm((f) => ({ ...f, [key]: value })); }

  async function submitGig(e) {
    e.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      await gigsApi.create({
        title: gigForm.title.trim(),
        venueId: gigForm.venueId,
        date: gigForm.date,
        startMin: toMin(gigForm.start),
        endMin: toMin(gigForm.end),
        genre: gigForm.genre,
        feeOffered: Number(gigForm.feeOffered),
        capacity: gigForm.capacity ? Number(gigForm.capacity) : undefined,
        description: gigForm.description.trim()
      });
      setNotice(`Gig “${gigForm.title}” is live — musicians will see it on the deck.`);
      setShowGigForm(false);
      setGigForm({ title: '', venueId: gigForm.venueId, date: '', start: '19:00', end: '22:00', genre: 'Indie Rock', feeOffered: '', capacity: '', description: '' });
      setParams({});
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitVenue(e) {
    e.preventDefault();
    setFormError('');
    setBusy(true);
    try {
      const v = await gigsApi.createVenue({
        name: venueForm.name.trim(), city: venueForm.city.trim(), address: venueForm.address.trim(),
        capacity: Number(venueForm.capacity), stage: venueForm.stage, description: venueForm.description.trim()
      });
      setNotice(`Venue “${v.name}” added.`);
      setShowVenueForm(false);
      setVenueForm({ name: '', city: '', address: '', capacity: '', stage: 'Main Stage', description: '' });
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function accept(app) {
    try {
      await applicationsApi.accept(app.id || app._id);
      setNotice(`Booked: ${app.musician?.actName || app.musician?.name}. Other pending applications for that gig were auto-rejected.`);
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function reject(app) {
    try {
      await applicationsApi.reject(app.id || app._id);
      setNotice('Application rejected.');
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function cancelGig(gig) {
    try {
      await gigsApi.cancel(gig.id || gig._id);
      setNotice(`Gig “${gig.title}” cancelled — the accepted booking was freed too.`);
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }

  async function reopenGig(gig) {
    try {
      await gigsApi.reopen(gig.id || gig._id);
      setNotice(`Gig “${gig.title}” is open again.`);
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="kicker">Command centre · Venue desk</span>
          <h1>Venue desk</h1>
          <p className="lede">Your rooms, your slots, your applicants — ranked with a transparent match score. Accepting one act books the gig and auto-rejects the rest.</p>
        </div>
        {notice && <p className="alert info" role="status">{notice}</p>}
        {loading && <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Opening the desk…</p>}
        {error && <p className="alert error" role="alert">{error}</p>}

        {!loading && !error && (
          <>
            <section className="panels" aria-label="Venues and actions">
              <div className="panel clay">
                <p className="panel-title"><span className="dot" />Your venues</p>
                {venues.length === 0 && <p>No venues yet — add your first room below.</p>}
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {venues.map((v) => (
                    <li key={v.id || v._id} style={{ borderBottom: '2px solid rgba(20,33,61,.15)', padding: '8px 0' }}>
                      <b>{v.name}</b> <span className="gig-meta">· {v.city} · {v.stage} · capacity {v.capacity}</span>
                    </li>
                  ))}
                </ul>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
                  <button type="button" className="btn small primary" onClick={() => setShowGigForm(true)} disabled={venues.length === 0}>+ Post a gig slot</button>
                  <button type="button" className="btn small ghost" onClick={() => setShowVenueForm(true)}>+ Add a venue</button>
                </div>
              </div>
              <div className="panel clay yellow">
                <p className="panel-title"><span className="dot" />The board at a glance</p>
                <p><b>{gigs.filter((g) => g.status === 'open').length}</b> open slots · <b>{gigs.filter((g) => g.status === 'booked').length}</b> booked · <b>{gigs.length}</b> total gigs</p>
                <p className="gig-meta">New gigs and application changes arrive live over Socket.io — no refresh needed.</p>
              </div>
            </section>

            <section style={{ marginTop: '32px' }} aria-labelledby="gigs-title">
              <h2 id="gigs-title">Your gigs &amp; applications</h2>
              {gigs.length === 0 && (
                <div className="empty">
                  <p className="display">No gigs posted yet.</p>
                  <p>Post your first slot and musicians will start swiping.</p>
                </div>
              )}
              <div className="panels">
                {gigs.map((g) => {
                  const id = g.id || g._id;
                  const apps = appsByGig[id] || [];
                  const rank = rankByGig[id];
                  return (
                    <article key={id} className="panel clay">
                      <span className={`status-pill ${g.status}`}>{g.status}</span>
                      <h3 style={{ marginTop: '10px' }}><Link to={`/gigs/${id}`} style={{ color: 'var(--ink)', textDecoration: 'none' }}>{g.title}</Link></h3>
                      <p className="gig-meta">{g.venue?.name} · {formatDate(g.date)} · {formatTime(g.startMin)} – {formatTime(g.endMin)} · {g.genre} · <b>{formatRupees(g.feeOffered)}</b></p>
                      {g.bookedMusician && <p><b>Booked:</b> {g.bookedMusician.actName || g.bookedMusician.name}</p>}
                      <p><b>Applications ({apps.length})</b></p>
                      {apps.length === 0 && <p className="gig-meta">No applications yet.</p>}
                      <ul style={{ listStyle: 'none', margin: '0 0 12px', padding: 0 }}>
                        {apps.map((a) => (
                          <li key={a.id || a._id} style={{ borderBottom: '2px solid rgba(20,33,61,.12)', padding: '8px 0', display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span>
                              <b>{a.musician?.actName || a.musician?.name}</b>{' '}
                              <span className={`status-pill ${a.status}`}>{a.status}</span>
                              <br /><span className="gig-meta">{(a.setlist || []).length} songs · {a.setMinutes} min · {formatRupees(a.musician?.expectedFee)} expected</span>
                            </span>
                            {a.status === 'pending' && g.status === 'open' && (
                              <span className="row-actions">
                                <button type="button" className="btn small primary" onClick={() => accept(a)}>Accept</button>
                                <button type="button" className="btn small ghost" onClick={() => reject(a)}>Reject</button>
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {rank && rank.ranked.length > 0 && (
                        <p className="gig-meta">
                          Top match: <b>{rank.ranked[0].musician.actName || rank.ranked[0].musician.name}</b> — score {rank.ranked[0].score}
                          {' '}· <Link to={`/gigs/${id}`}>Full ranking →</Link>
                        </p>
                      )}
                      <div className="row-actions">
                        {g.status === 'open' && <button type="button" className="btn small danger" onClick={() => cancelGig(g)}>Cancel gig</button>}
                        {g.status === 'cancelled' && <button type="button" className="btn small mint" onClick={() => reopenGig(g)}>Reopen gig</button>}
                        <Link className="btn small ghost" to={`/gigs/${id}`}>Details</Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>

      {showGigForm && (
        <Modal title="Post a gig slot" onClose={() => { setShowGigForm(false); setParams({}); }}>
          {formError && <p className="alert error" role="alert">{formError}</p>}
          <form onSubmit={submitGig} noValidate>
            <div className="field">
              <label htmlFor="gig-title">Gig title</label>
              <input id="gig-title" value={gigForm.title} onChange={(e) => setG('title', e.target.value)} placeholder="e.g. Friday Indie Night" required />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="gig-venue">Venue</label>
                <select id="gig-venue" value={gigForm.venueId} onChange={(e) => setG('venueId', e.target.value)}>
                  {venues.map((v) => <option key={v.id || v._id} value={v.id || v._id}>{v.name} — {v.city}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="gig-date">Date</label>
                <input id="gig-date" type="date" value={gigForm.date} onChange={(e) => setG('date', e.target.value)} required />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="gig-start">Start time</label>
                <input id="gig-start" type="time" value={gigForm.start} onChange={(e) => setG('start', e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="gig-end">End time</label>
                <input id="gig-end" type="time" value={gigForm.end} onChange={(e) => setG('end', e.target.value)} required />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="gig-genre">Genre</label>
                <select id="gig-genre" value={gigForm.genre} onChange={(e) => setG('genre', e.target.value)}>
                  {GENRES.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="gig-fee">Fee offered (₹)</label>
                <input id="gig-fee" type="number" min="0" value={gigForm.feeOffered} onChange={(e) => setG('feeOffered', e.target.value)} placeholder="e.g. 20000" required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="gig-capacity">Capacity (leave blank to use the venue&rsquo;s)</label>
              <input id="gig-capacity" type="number" min="10" value={gigForm.capacity} onChange={(e) => setG('capacity', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="gig-desc">Description</label>
              <textarea id="gig-desc" rows={3} value={gigForm.description} onChange={(e) => setG('description', e.target.value)} placeholder="What should the act know?" />
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Posting…' : 'Post gig'}</button>
              <button type="button" className="btn ghost" onClick={() => { setShowGigForm(false); setParams({}); }}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}

      {showVenueForm && (
        <Modal title="Add a venue" onClose={() => setShowVenueForm(false)}>
          {formError && <p className="alert error" role="alert">{formError}</p>}
          <form onSubmit={submitVenue} noValidate>
            <div className="field">
              <label htmlFor="venue-name">Venue name</label>
              <input id="venue-name" value={venueForm.name} onChange={(e) => setV('name', e.target.value)} required />
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="venue-city">City</label>
                <input id="venue-city" value={venueForm.city} onChange={(e) => setV('city', e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="venue-capacity">Capacity</label>
                <input id="venue-capacity" type="number" min="10" value={venueForm.capacity} onChange={(e) => setV('capacity', e.target.value)} required />
              </div>
            </div>
            <div className="field">
              <label htmlFor="venue-address">Address</label>
              <input id="venue-address" value={venueForm.address} onChange={(e) => setV('address', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="venue-stage">Stage name</label>
              <input id="venue-stage" value={venueForm.stage} onChange={(e) => setV('stage', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="venue-desc">Description</label>
              <textarea id="venue-desc" rows={3} value={venueForm.description} onChange={(e) => setV('description', e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Adding…' : 'Add venue'}</button>
              <button type="button" className="btn ghost" onClick={() => setShowVenueForm(false)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
