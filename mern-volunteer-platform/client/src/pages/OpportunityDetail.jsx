import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import { opportunitiesApi, shiftsApi, matchesApi, CAUSE_COLOURS } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import OpportunityArt from '../components/OpportunityArt.jsx';
import CompleteShiftModal from '../components/CompleteShiftModal.jsx';

function fmtWhen(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
  });
}

function hoursBetween(a, b) {
  return Math.max(0, (new Date(b) - new Date(a)) / 3600000);
}

export default function OpportunityDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [opp, setOpp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyShift, setBusyShift] = useState(null);
  const [myScores, setMyScores] = useState({});
  const [completeShift, setCompleteShift] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);

  function load() {
    setLoading(true);
    opportunitiesApi.get(id)
      .then(setOpp)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!user) return;
    matchesApi.mine()
      .then((rows) => {
        const map = {};
        rows.forEach((r) => { map[r.shift._id] = r; });
        setMyScores(map);
      })
      .catch(() => {});
  }, [user, id]);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('kindred:refresh', onRefresh);
    return () => window.removeEventListener('kindred:refresh', onRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function signup(shiftId) {
    setBusyShift(shiftId);
    setNotice('');
    setError('');
    try {
      const res = await shiftsApi.signup(shiftId);
      setNotice(res.status === 'waitlisted'
        ? 'The shift was full — you are on the waitlist and will be promoted automatically if a seat frees up.'
        : 'You are confirmed for this shift. See you there.');
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyShift(null);
    }
  }

  async function cancelSignup(shiftId) {
    setBusyShift(shiftId);
    setNotice('');
    setError('');
    try {
      const res = await shiftsApi.cancelSignup(shiftId);
      setNotice(res.promoted
        ? 'Your seat was released and the next volunteer on the waitlist was promoted into it.'
        : 'Your sign-up was cancelled and the seat is open again.');
      setConfirmCancel(null);
      load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyShift(null);
    }
  }

  if (loading) {
    return (
      <div className="wrap"><section className="section">
        <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading opportunity…</p></div>
      </section></div>
    );
  }
  if (error && !opp) {
    return (
      <div className="wrap"><section className="section">
        <div className="state-box" role="alert"><h2>Could not load this opportunity</h2><p>{error}</p></div>
      </section></div>
    );
  }

  const isOrganiser = user && (user.id === opp.organiser?._id || user.role === 'admin');
  const upcoming = opp.shifts.filter((s) => s.status === 'scheduled');
  const past = opp.shifts.filter((s) => s.status !== 'scheduled');

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="opp-title">
        <div className="opp-art" style={{ borderRadius: '22px', marginBottom: 24, height: 180 }}>
          <OpportunityArt hue={opp.hue} cause={opp.cause} />
        </div>
        <p className="eyebrow">{opp.cause}</p>
        <h1 id="opp-title" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.4rem)' }}>{opp.title}</h1>
        <p className="lede" style={{ maxWidth: '62ch' }}>{opp.description}</p>
        <div className="opp-meta" style={{ fontSize: '0.95rem' }}>
          <span><strong>{opp.location}</strong></span>
          <span>·</span>
          <span>Organised by {opp.organiser?.name || 'Kindred organiser'}</span>
          {opp.commitment && <><span>·</span><span>{opp.commitment}</span></>}
        </div>
        <div className="chip-row" style={{ marginTop: 12 }}>
          {opp.skillsNeeded.map((s) => <span className="pill" key={s}>{s}</span>)}
          <span className={`pill ${opp.status}`}>{opp.status === 'open' ? 'Accepting volunteers' : 'Closed'}</span>
        </div>

        <div aria-live="polite" style={{ marginTop: 20 }}>
          {notice && <div className="alert success" role="status">{notice}</div>}
          {error && <div className="alert error" role="alert">{error}</div>}
        </div>

        <div className="detail-grid" style={{ marginTop: 28 }}>
          <div>
            <h2>Shifts</h2>
            {upcoming.length === 0 && <p className="muted">No upcoming shifts — check back soon, or ask the organiser to add one.</p>}
            {upcoming.map((shift) => {
              const match = myScores[shift._id];
              const mine = shift.mySignup;
              return (
                <article className="shift-row" key={shift._id} aria-label={`Shift on ${fmtWhen(shift.startsAt)}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <p className="when" style={{ margin: '0 0 2px', fontWeight: 800 }}>{fmtWhen(shift.startsAt)}</p>
                      <p className="small muted" style={{ margin: 0 }}>
                        {hoursBetween(shift.startsAt, shift.endsAt)} hours · {shift.notes || 'No special notes'}
                      </p>
                      {shift.requiredSkills.length > 0 && (
                        <p className="small" style={{ margin: '6px 0 0' }}>Needs: {shift.requiredSkills.join(', ')}</p>
                      )}
                    </div>
                    {match && (
                      <div style={{ textAlign: 'right' }}>
                        <span className="match-score">{match.score}</span>
                        <span className="small muted" style={{ display: 'block' }}>your match / 100</span>
                      </div>
                    )}
                  </div>
                  <div className="coverage">
                    <div className="coverage-track" role="img" aria-label={`${shift.coverage.confirmed} of ${shift.coverage.capacity} seats filled`}>
                      <div
                        className={`coverage-fill${shift.coverage.coveragePct < 50 ? ' low' : ''}`}
                        style={{ width: `${shift.coverage.coveragePct}%` }}
                      />
                    </div>
                    <div className="coverage-label">
                      <span>{shift.coverage.confirmed} of {shift.coverage.capacity} seats filled</span>
                      <span>{shift.coverage.waitlisted > 0 ? `${shift.coverage.waitlisted} waiting` : ''}</span>
                    </div>
                  </div>
                  {shift.coverage.missingSkills.length > 0 && (
                    <p style={{ margin: '8px 0 0' }}>
                      <span className="risk-flag">At risk — still needs: {shift.coverage.missingSkills.join(', ')}</span>
                    </p>
                  )}
                  {match && (
                    <details style={{ marginTop: 10 }}>
                      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Why this score?</summary>
                      {match.factors.map((f) => (
                        <div className="factor-row" key={f.name}>
                          <span>{f.name} — {f.detail}</span>
                          <strong>{f.points}/{f.max}</strong>
                        </div>
                      ))}
                    </details>
                  )}
                  <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                    {user ? (
                      <>
                        <button
                          className="btn small"
                          type="button"
                          disabled={busyShift === shift._id}
                          onClick={() => signup(shift._id)}
                        >
                          {busyShift === shift._id ? 'Signing up…' : shift.coverage.confirmed >= shift.capacity ? 'Join the waitlist' : 'Sign up for this shift'}
                        </button>
                        <button
                          className="btn ghost small"
                          type="button"
                          disabled={busyShift === shift._id}
                          onClick={() => setConfirmCancel(shift)}
                        >
                          Cancel my sign-up
                        </button>
                      </>
                    ) : (
                      <a className="btn small" href="/login">Sign in to join this shift</a>
                    )}
                    {isOrganiser && (
                      <button className="btn clay small" type="button" onClick={() => setCompleteShift(shift)}>
                        Mark attendance
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
            {past.length > 0 && (
              <>
                <h3 style={{ marginTop: 28 }}>Past shifts</h3>
                {past.map((shift) => (
                  <article className="shift-row past" key={shift._id}>
                    <p style={{ margin: 0 }}><strong>{fmtWhen(shift.startsAt)}</strong> · {shift.status} · {shift.coverage.confirmed} attended</p>
                  </article>
                ))}
              </>
            )}
          </div>
          <aside>
            <div className="panel">
              <h3>About the organiser</h3>
              <p style={{ marginBottom: 4 }}><strong>{opp.organiser?.name}</strong></p>
              <p className="muted small">{opp.organiser?.bio || 'A Kindred organiser.'}</p>
              {opp.organiser?.ratingAvg > 0 && (
                <p className="small">Rated {opp.organiser.ratingAvg.toFixed(1)} / 5 by {opp.organiser.ratingCount} volunteers</p>
              )}
              <hr className="rule" />
              <h3>How coverage works</h3>
              <p className="small muted">
                Each shift shows its seats filled and which required skills are
                still uncovered. A shift under half full, or missing a required
                skill, is flagged at risk so organisers can act before the day.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {completeShift && (
        <CompleteShiftModal
          shift={completeShift}
          onClose={() => setCompleteShift(null)}
          onDone={(msg) => { setNotice(msg); setCompleteShift(null); load(); }}
        />
      )}
      {confirmCancel && (
        <Modal title="Cancel your sign-up?" onClose={() => setConfirmCancel(null)}>
          <p>
            This releases your seat on {fmtWhen(confirmCancel.startsAt)}.
            {confirmCancel.coverage.waitlisted > 0
              ? ' The first volunteer on the waitlist will be promoted into it automatically.'
              : ' The seat will open up for someone else.'}
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button className="btn clay" type="button" onClick={() => cancelSignup(confirmCancel._id)}>Yes, cancel it</button>
            <button className="btn ghost" type="button" onClick={() => setConfirmCancel(null)}>Keep my seat</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
