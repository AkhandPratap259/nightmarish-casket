import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import SetlistBuilder from '../components/SetlistBuilder.jsx';
import Modal from '../components/Modal.jsx';
import { formatDate, formatRupees, formatTime } from '../api';

export default function MyGigs() {
  const { user } = useAuth();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editApp, setEditApp] = useState(null);
  const [setlist, setSetlist] = useState([]);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  function load() {
    applicationsApi.mine()
      .then((a) => { setApps(a); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }

  useEffect(load, []);

  useEffect(() => {
    function refresh() { load(); }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cancel(app) {
    try {
      await applicationsApi.cancel(app.id || app._id);
      setNotice(`Application for “${app.gig?.title}” ${app.status === 'accepted' ? 'cancelled — the gig is open again' : 'withdrawn'}.`);
      load();
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function saveSetlist() {
    if (!editApp) return;
    const total = setlist.reduce((s, song) => s + (song.durationMin || 0), 0);
    if (total > (editApp.slotMinutes || 0)) {
      setSaveError(`Your set runs ${total - editApp.slotMinutes} minutes over the slot. Trim it before saving.`);
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await applicationsApi.updateSetlist(editApp.id || editApp._id, setlist);
      setEditApp(null);
      setNotice('Setlist saved.');
      load();
    } catch (e) {
      setSaveError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (!user) return <div className="page"><div className="wrap"><p className="alert info">Sign in as a musician to see your applications.</p><Link className="btn primary" to="/login">Sign in</Link></div></div>;
  if (user.role !== 'musician') return <div className="page"><div className="wrap"><p className="alert info">My gigs is for musician accounts. Venues manage applications from the venue desk.</p><Link className="btn" to="/venue-desk">Go to the venue desk</Link></div></div>;

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="kicker">{user.actName || user.name} · Musician</span>
          <h1>My gigs</h1>
          <p className="lede">Every application you have sent, with its status and setlist. Accepted bookings can be cancelled — the gig reopens for other acts.</p>
        </div>
        {notice && <p className="alert info" role="status">{notice}</p>}
        {loading && <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Loading your gigs…</p>}
        {error && <p className="alert error" role="alert">{error}</p>}
        {!loading && !error && apps.length === 0 && (
          <div className="empty">
            <p className="display">No applications yet.</p>
            <p>Your first booking starts with a swipe.</p>
            <Link className="btn primary" to="/browse">Browse the deck</Link>
          </div>
        )}
        <div className="panels">
          {apps.map((a) => (
            <article key={a.id || a._id} className={`panel clay${a.status === 'accepted' ? ' mint' : ''}`}>
              <span className={`status-pill ${a.status}`}>{a.status}</span>
              <h2 style={{ marginTop: '12px' }}>{a.gig?.title}</h2>
              <p className="gig-meta">
                {a.gig?.venue?.name} · {a.gig?.venue?.stage}<br />
                {a.gig ? `${formatDate(a.gig.date)} · ${formatTime(a.gig.startMin)} – ${formatTime(a.gig.endMin)} · ${a.gig.city}` : ''}<br />
                Fee offered: <b>{formatRupees(a.gig?.feeOffered)}</b> · Slot: {a.slotMinutes} min
              </p>
              <p><b>Setlist:</b> {(a.setlist || []).length ? `${a.setlist.length} songs · ${a.setMinutes} min` : 'No songs yet'}</p>
              {(a.setlist || []).length > 0 && (
                <ol style={{ margin: '0 0 12px', paddingLeft: '20px' }}>
                  {a.setlist.map((s, i) => <li key={i}>{s.title} — {s.durationMin} min</li>)}
                </ol>
              )}
              {a.message && <p className="gig-meta">Your note: “{a.message}”</p>}
              <div className="row-actions">
                {(a.status === 'pending' || a.status === 'accepted') && (
                  <button type="button" className="btn small mint" onClick={() => { setEditApp(a); setSetlist(a.setlist || []); setSaveError(''); }}>
                    Edit setlist
                  </button>
                )}
                {(a.status === 'pending' || a.status === 'accepted') && (
                  <button type="button" className="btn small danger" onClick={() => cancel(a)}>
                    {a.status === 'accepted' ? 'Cancel booking' : 'Withdraw'}
                  </button>
                )}
                <Link className="btn small ghost" to={`/gigs/${a.gig?._id || a.gig?.id}`}>Gig details</Link>
              </div>
            </article>
          ))}
        </div>
      </div>

      {editApp && (
        <Modal title={`Setlist: ${editApp.gig?.title}`} onClose={() => setEditApp(null)}>
          {saveError && <p className="alert error" role="alert">{saveError}</p>}
          <SetlistBuilder initial={setlist} slotMinutes={editApp.slotMinutes || 0} onChange={setSetlist} />
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
            <button type="button" className="btn primary" onClick={saveSetlist} disabled={saving}>{saving ? 'Saving…' : 'Save setlist'}</button>
            <button type="button" className="btn ghost" onClick={() => setEditApp(null)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
