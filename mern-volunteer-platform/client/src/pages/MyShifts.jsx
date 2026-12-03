import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signupsApi, shiftsApi } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';

function fmtWhen(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
  });
}

// B10 — Kanban lanes: Confirmed · Waitlisted · Attended. The lanes are
// the volunteer's shift pipeline, live-updated over Socket.io.
export default function MyShifts() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [signups, setSignups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    signupsApi.mine()
      .then(setSignups)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    load();
    const onRefresh = () => load();
    window.addEventListener('kindred:refresh', onRefresh);
    return () => window.removeEventListener('kindred:refresh', onRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  async function cancel(signup) {
    setBusy(true);
    try {
      await shiftsApi.cancelSignup(signup.shift._id);
      setNotice('Your sign-up was cancelled and the seat is open again.');
      setConfirmCancel(null);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const lanes = [
    {
      key: 'confirmed',
      title: 'Confirmed',
      items: signups.filter((s) => s.status === 'confirmed' && s.shift.status === 'scheduled')
    },
    {
      key: 'waitlisted',
      title: 'Waitlisted',
      items: signups.filter((s) => s.status === 'waitlisted' && s.shift.status === 'scheduled')
    },
    {
      key: 'attended',
      title: 'Done & verified',
      items: signups.filter((s) => s.status === 'attended' || s.shift.status === 'completed')
    }
  ];

  if (authLoading) {
    return (
      <div className="wrap"><section className="section">
        <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading your shifts…</p></div>
      </section></div>
    );
  }
  if (!user) return null;

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="shifts-title">
        <p className="eyebrow">Your shift pipeline</p>
        <h1 id="shifts-title" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.4rem)' }}>My shifts</h1>
        <p className="lede" style={{ maxWidth: '60ch' }}>
          Confirmed shifts, waitlists and completed work — one board.
          Cancel a confirmed shift and the next volunteer on the waitlist
          is promoted automatically.
        </p>
        <div aria-live="polite">
          {notice && <div className="alert success" role="status">{notice}</div>}
          {error && <div className="alert error" role="alert">{error}</div>}
        </div>
        {loading ? (
          <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading your shifts…</p></div>
        ) : signups.length === 0 ? (
          <div className="state-box">
            <h2>No shifts yet</h2>
            <p>Find an opportunity and sign up for a shift — your board fills up here.</p>
            <Link className="btn" to="/opportunities">Browse opportunities</Link>
          </div>
        ) : (
          <div className="kanban">
            {lanes.map((lane) => (
              <section className="lane" key={lane.key} aria-label={`${lane.title} shifts`}>
                <div className="lane-head">
                  <h3>{lane.title}</h3>
                  <span className="lane-count">{lane.items.length}</span>
                </div>
                <div className="lane-cards">
                  {lane.items.length === 0 && (
                    <div className="lane-empty">Nothing here yet.</div>
                  )}
                  {lane.items.map((s) => (
                    <article
                      key={s._id}
                      className={`shift-card ${lane.key === 'waitlisted' ? 'waitlisted' : ''} ${lane.key === 'attended' ? 'done' : ''}`}
                    >
                      <h4>
                        <Link to={`/opportunities/${s.shift.opportunity._id}`}>{s.shift.opportunity.title}</Link>
                      </h4>
                      <p className="when">{fmtWhen(s.shift.startsAt)}</p>
                      <p className="small muted" style={{ margin: '2px 0 10px' }}>
                        {s.shift.opportunity.location}
                        {s.status === 'waitlisted' && s.waitlistPosition ? ` · Waitlist #${s.waitlistPosition}` : ''}
                      </p>
                      {lane.key !== 'attended' && (
                        <button className="btn ghost small" type="button" onClick={() => setConfirmCancel(s)}>
                          Cancel sign-up
                        </button>
                      )}
                      {lane.key === 'attended' && (
                        <span className="pill open">Hours verified ✓</span>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>
      {confirmCancel && (
        <Modal title="Cancel your sign-up?" onClose={() => setConfirmCancel(null)}>
          <p>
            This releases your seat for <strong>{confirmCancel.shift.opportunity.title}</strong> on{' '}
            {fmtWhen(confirmCancel.shift.startsAt)}. The next volunteer on the waitlist, if any,
            will be promoted automatically.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button className="btn clay" type="button" disabled={busy} onClick={() => cancel(confirmCancel)}>
              {busy ? 'Cancelling…' : 'Yes, cancel it'}
            </button>
            <button className="btn ghost" type="button" onClick={() => setConfirmCancel(null)}>Keep my seat</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
