import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { opportunitiesApi, shiftsApi, dashboardApi, matchesApi, CAUSES, SKILLS } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import CompleteShiftModal from '../components/CompleteShiftModal.jsx';
import Modal from '../components/Modal.jsx';

function fmtWhen(iso) {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
  });
}

export default function Organiser() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [desk, setDesk] = useState(null);
  const [myOpps, setMyOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [completeShift, setCompleteShift] = useState(null);
  const [rankings, setRankings] = useState(null);
  const [rankingShift, setRankingShift] = useState(null);

  const [oppForm, setOppForm] = useState({ title: '', cause: 'Environment', description: '', location: '', neighbourhood: '', commitment: '', skillsNeeded: [] });
  const [shiftForm, setShiftForm] = useState({ opportunity: '', startsAt: '', endsAt: '', capacity: 4, requiredSkills: [] });
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    Promise.all([
      dashboardApi.organiser(),
      opportunitiesApi.list({ sort: 'newest' })
    ])
      .then(([d, opps]) => {
        setDesk(d);
        const mine = opps.filter((o) => o.organiser?._id === user?.id || o.organiser === user?.id);
        setMyOpps(mine);
        if (mine.length && !shiftForm.opportunity) {
          setShiftForm((f) => ({ ...f, opportunity: mine[0]._id }));
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role === 'volunteer') {
      navigate('/opportunities');
      return;
    }
    load();
    const onRefresh = () => load();
    window.addEventListener('kindred:refresh', onRefresh);
    return () => window.removeEventListener('kindred:refresh', onRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  function toggleSkill(list, value, setList) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  async function createOpp(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const opp = await opportunitiesApi.create({
        ...oppForm,
        hue: 20 + Math.floor(Math.random() * 140)
      });
      setNotice(`Opportunity “${opp.title}” created. Add its first shift below.`);
      setOppForm({ title: '', cause: 'Environment', description: '', location: '', neighbourhood: '', commitment: '', skillsNeeded: [] });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createShift(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await shiftsApi.create({
        ...shiftForm,
        capacity: Number(shiftForm.capacity)
      });
      setNotice('Shift added. Volunteers can sign up now.');
      setShiftForm((f) => ({ ...f, startsAt: '', endsAt: '' }));
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function showRankings(shift) {
    setRankingShift(shift);
    try {
      const rows = await matchesApi.forShift(shift._id);
      setRankings(rows);
    } catch (e) {
      setError(e.message);
      setRankingShift(null);
    }
  }

  if (authLoading) {
    return (
      <div className="wrap"><section className="section">
        <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading your desk…</p></div>
      </section></div>
    );
  }
  if (!user || user.role === 'volunteer') return null;

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="desk-title">
        <p className="eyebrow">Organiser desk</p>
        <h1 id="desk-title" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.4rem)' }}>Keep every shift staffed</h1>
        <div aria-live="polite">
          {notice && <div className="alert success" role="status">{notice}</div>}
          {error && <div className="alert error" role="alert">{error}</div>}
        </div>

        {loading ? (
          <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading your desk…</p></div>
        ) : desk && (
          <>
            <div className="bento">
              <div className="bento-tile third">
                <span className="num">{desk.opportunities}</span>
                <h3>Your opportunities</h3>
                <p className="muted" style={{ marginBottom: 0 }}>{desk.upcomingShifts} upcoming shifts</p>
              </div>
              <div className="bento-tile third">
                <span className="num">{desk.volunteersNeeded}</span>
                <h3>Volunteers still needed</h3>
                <p className="muted" style={{ marginBottom: 0 }}>Open seats across your upcoming shifts</p>
              </div>
              <div className="bento-tile third">
                <span className="num" style={{ color: desk.atRisk.length ? 'var(--clay-deep)' : 'inherit' }}>{desk.atRisk.length}</span>
                <h3>At-risk shifts</h3>
                <p className="muted" style={{ marginBottom: 0 }}>Under half full, or missing a required skill</p>
              </div>
            </div>

            {desk.atRisk.length > 0 && (
              <div className="alert info" role="alert">
                <strong>Needs attention: </strong>
                {desk.atRisk.map((s) => `${s.opportunity?.title || 'Shift'} — ${fmtWhen(s.startsAt)} (${s.coverage.confirmed}/${s.capacity} filled)`).join('; ')}
              </div>
            )}

            <h2>Upcoming shifts</h2>
            {desk.shifts.length === 0 ? (
              <div className="state-box"><p>No upcoming shifts yet — create an opportunity and add its first shift below.</p></div>
            ) : (
              desk.shifts.map((s) => (
                <article className="shift-row" key={s._id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                      <p style={{ margin: '0 0 2px' }}><strong>{s.opportunity?.title}</strong> · {fmtWhen(s.startsAt)}</p>
                      <p className="small muted" style={{ margin: 0 }}>{s.opportunity?.location}</p>
                    </div>
                    <span className="small"><strong>{s.coverage.confirmed}/{s.capacity}</strong> filled</span>
                  </div>
                  <div className="coverage">
                    <div className="coverage-track">
                      <div className={`coverage-fill${s.coverage.coveragePct < 50 ? ' low' : ''}`} style={{ width: `${s.coverage.coveragePct}%` }} />
                    </div>
                  </div>
                  {s.coverage.missingSkills.length > 0 && (
                    <p style={{ margin: '8px 0 0' }}><span className="risk-flag">Still needs: {s.coverage.missingSkills.join(', ')}</span></p>
                  )}
                  <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                    <button className="btn small" type="button" onClick={() => setCompleteShift(s)}>Mark attendance</button>
                    <button className="btn ghost small" type="button" onClick={() => showRankings(s)}>Best-fit volunteers</button>
                    <Link className="btn ghost small" to={`/opportunities/${s.opportunity?._id}`}>View opportunity</Link>
                  </div>
                </article>
              ))
            )}

            <div className="two-col" style={{ marginTop: 36 }}>
              <div className="panel">
                <h2>New opportunity</h2>
                <form onSubmit={createOpp}>
                  <div className="field">
                    <label htmlFor="opp-title">Title</label>
                    <input id="opp-title" required value={oppForm.title} onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })} placeholder="e.g. Riverside Park Restoration" />
                  </div>
                  <div className="field">
                    <label htmlFor="opp-cause">Cause</label>
                    <select id="opp-cause" value={oppForm.cause} onChange={(e) => setOppForm({ ...oppForm, cause: e.target.value })}>
                      {CAUSES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="opp-desc">Description</label>
                    <textarea id="opp-desc" required rows={4} value={oppForm.description} onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })} placeholder="What will volunteers actually do?" />
                  </div>
                  <div className="field">
                    <label htmlFor="opp-location">Location</label>
                    <input id="opp-location" required value={oppForm.location} onChange={(e) => setOppForm({ ...oppForm, location: e.target.value })} placeholder="Where do volunteers meet?" />
                  </div>
                  <div className="field">
                    <label htmlFor="opp-area">Neighbourhood</label>
                    <input id="opp-area" value={oppForm.neighbourhood} onChange={(e) => setOppForm({ ...oppForm, neighbourhood: e.target.value })} placeholder="e.g. Civil Lines" />
                  </div>
                  <div className="field">
                    <label htmlFor="opp-commit">Commitment</label>
                    <input id="opp-commit" value={oppForm.commitment} onChange={(e) => setOppForm({ ...oppForm, commitment: e.target.value })} placeholder="e.g. Saturdays, 3 hours" />
                  </div>
                  <div className="field">
                    <span className="field-label" style={{ fontWeight: 700, fontSize: '0.92rem', display: 'block', marginBottom: 6 }}>Skills needed</span>
                    <div className="chip-row">
                      {SKILLS.map((s) => (
                        <button key={s} type="button" className="chip" aria-pressed={oppForm.skillsNeeded.includes(s)} onClick={() => toggleSkill(oppForm.skillsNeeded, s, (next) => setOppForm((f) => ({ ...f, skillsNeeded: next })))}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button className="btn block" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create opportunity'}</button>
                </form>
              </div>

              <div className="panel">
                <h2>Add a shift</h2>
                {myOpps.length === 0 ? (
                  <p className="muted">Create an opportunity first — shifts belong to one.</p>
                ) : (
                  <form onSubmit={createShift}>
                    <div className="field">
                      <label htmlFor="shift-opp">Opportunity</label>
                      <select id="shift-opp" value={shiftForm.opportunity} onChange={(e) => setShiftForm({ ...shiftForm, opportunity: e.target.value })}>
                        {myOpps.map((o) => <option key={o._id} value={o._id}>{o.title}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="shift-start">Starts</label>
                      <input id="shift-start" type="datetime-local" required value={shiftForm.startsAt} onChange={(e) => setShiftForm({ ...shiftForm, startsAt: e.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor="shift-end">Ends</label>
                      <input id="shift-end" type="datetime-local" required value={shiftForm.endsAt} onChange={(e) => setShiftForm({ ...shiftForm, endsAt: e.target.value })} />
                    </div>
                    <div className="field">
                      <label htmlFor="shift-cap">Capacity (seats)</label>
                      <input id="shift-cap" type="number" min="1" max="100" required value={shiftForm.capacity} onChange={(e) => setShiftForm({ ...shiftForm, capacity: e.target.value })} />
                    </div>
                    <div className="field">
                      <span style={{ fontWeight: 700, fontSize: '0.92rem', display: 'block', marginBottom: 6 }}>Required skills</span>
                      <div className="chip-row">
                        {SKILLS.map((s) => (
                          <button key={s} type="button" className="chip" aria-pressed={shiftForm.requiredSkills.includes(s)} onClick={() => setShiftForm((f) => ({ ...f, requiredSkills: f.requiredSkills.includes(s) ? f.requiredSkills.filter((x) => x !== s) : [...f.requiredSkills, s] }))}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button className="btn block" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add shift'}</button>
                  </form>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {completeShift && (
        <CompleteShiftModal
          shift={completeShift}
          onClose={() => setCompleteShift(null)}
          onDone={(msg) => { setNotice(msg); setCompleteShift(null); load(); }}
        />
      )}
      {rankingShift && (
        <Modal title={`Best fits — ${rankingShift.opportunity?.title || 'shift'}`} onClose={() => { setRankingShift(null); setRankings(null); }}>
          {!rankings ? (
            <p role="status">Scoring volunteers…</p>
          ) : rankings.length === 0 ? (
            <p>No available volunteers match this shift yet.</p>
          ) : (
            rankings.map((r) => (
              <div className="factor-row" key={r.volunteer.id} style={{ display: 'block' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{r.volunteer.name}</strong>
                  <strong>{r.score} / 100</strong>
                </div>
                <span className="small muted">
                  {r.volunteer.skills.join(', ') || 'No skills listed'} · {r.volunteer.hoursVerified}h verified
                </span>
              </div>
            ))
          )}
        </Modal>
      )}
    </div>
  );
}
