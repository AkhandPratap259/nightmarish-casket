import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { impactApi, dashboardApi } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { HoursByCauseChart, MonthlyTrend } from '../components/ImpactChart.jsx';
import Reveal from '../components/Reveal.jsx';

// B1 + B10 MIXUP: this dashboard pairs a bento grid of impact tiles
// with a Kanban strip of the volunteer's next shifts.
export default function Impact() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    Promise.all([impactApi.me(), dashboardApi.me()])
      .then(([impact, dash]) => {
        setData(impact);
        setNext(dash);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user, authLoading, navigate]);

  if (authLoading) {
    return (
      <div className="wrap"><section className="section">
        <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading your impact…</p></div>
      </section></div>
    );
  }
  if (!user) return null;

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="impact-title">
        <p className="eyebrow">Verified, never self-reported</p>
        <h1 id="impact-title" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.4rem)' }}>My impact</h1>
        {loading ? (
          <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading your impact…</p></div>
        ) : error ? (
          <div className="alert error" role="alert">{error}</div>
        ) : (
          <>
            <div className="bento">
              <div className="bento-tile wide">
                <span className="num">{data.stats.hoursVerified}h</span>
                <h3>Verified hours</h3>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Credited by organisers after attended shifts. Nothing here is self-reported.
                </p>
                <div style={{ marginTop: 18 }}>
                  <HoursByCauseChart data={data.hoursByCause} />
                </div>
              </div>
              <div className="bento-tile tall">
                <span className="num">{data.stats.shiftsAttended}</span>
                <h3>Shifts attended</h3>
                <p className="muted">
                  {data.stats.shiftsNoShow > 0
                    ? `${data.stats.shiftsNoShow} no-show${data.stats.shiftsNoShow === 1 ? '' : 's'} — reliability counts in your match score.`
                    : 'No no-shows. Your reliability is perfect.'}
                </p>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Causes worked: <strong>{data.stats.causesWorked}</strong>
                </p>
              </div>
              <div className="bento-tile half">
                <h3>Last six months</h3>
                <MonthlyTrend trend={data.trend} />
              </div>
              <div className="bento-tile half">
                <h3>Badges</h3>
                <div className="badge-grid">
                  {data.badges.map((b) => (
                    <div className={`badge${b.earned ? ' earned' : ''}`} key={b.key}>
                      <div className="badge-name">{b.label}</div>
                      <div className="badge-state">{b.earned ? 'Earned ✓' : b.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Reveal>
              <h2>Next up</h2>
              {next?.nextShifts?.length ? (
                <div className="kanban" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <section className="lane" aria-label="Upcoming confirmed shifts">
                    <div className="lane-head"><h3>Confirmed</h3><span className="lane-count">{next.nextShifts.length}</span></div>
                    <div className="lane-cards">
                      {next.nextShifts.map((s) => (
                        <article className="shift-card" key={s._id}>
                          <h4><Link to={`/opportunities/${s.shift.opportunity._id}`}>{s.shift.opportunity.title}</Link></h4>
                          <p className="when">
                            {new Date(s.shift.startsAt).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                          </p>
                          <p className="small muted" style={{ margin: 0 }}>{s.shift.opportunity.location}</p>
                        </article>
                      ))}
                    </div>
                  </section>
                  <section className="lane" aria-label="Waitlist">
                    <div className="lane-head"><h3>Waitlisted</h3><span className="lane-count">{next.waitlisted}</span></div>
                    <div className="lane-cards">
                      {next.waitlisted === 0
                        ? <div className="lane-empty">Nothing on the waitlist.</div>
                        : <p className="small" style={{ margin: 0 }}>You are on the waitlist for {next.waitlisted} shift{next.waitlisted === 1 ? '' : 's'}. Manage them on <Link to="/my-shifts">My shifts</Link>.</p>}
                    </div>
                  </section>
                </div>
              ) : (
                <div className="state-box">
                  <p>No upcoming shifts. <Link to="/opportunities">Find a shift</Link> to keep growing your impact.</p>
                </div>
              )}
            </Reveal>

            <Reveal>
              <h2 style={{ marginTop: 40 }}>Verified hours ledger</h2>
              {data.entries.length === 0 ? (
                <div className="state-box"><p>No verified hours yet — complete a shift and the entry appears here.</p></div>
              ) : (
                <div className="panel" style={{ padding: '8px 24px' }}>
                  {data.entries.slice(0, 10).map((e) => (
                    <div className="factor-row" key={e._id}>
                      <span>
                        <strong>{e.opportunity?.title || 'Shift'}</strong>
                        {' · '}
                        {new Date(e.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                      <strong>+{e.hours}h verified</strong>
                    </div>
                  ))}
                </div>
              )}
            </Reveal>
          </>
        )}
      </section>
    </div>
  );
}
