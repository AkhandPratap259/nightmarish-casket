import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, inr, STATUS_LABELS } from '../api.js';
import { useAuth } from '../App.jsx';

function Bars({ title, data, labelFor = (k) => k }) {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className="panel paper" aria-label={title}>
      <h2>{title}</h2>
      {entries.length === 0 ? <p className="muted">Nothing recorded yet.</p> : entries.map(([k, v]) => (
        <div key={k} className="bar-row">
          <span className="bar-label">{labelFor(k)}</span>
          <span className="bar-track" aria-hidden="true"><span style={{ width: `${(v / max) * 100}%` }} /></span>
          <span className="bar-value mono">{v}</span>
        </div>
      ))}
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [a, setA] = useState(null);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.analytics()
      .then((d) => { setA(d.analytics); setState('ready'); })
      .catch((e) => { setError(e.message); setState('error'); });
  }, []);

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker mono">SIGNAL ROOM · {user.role.toUpperCase()} VIEW</p>
      <h1>Dashboard</h1>
      <p className="lede">
        {user.role === 'member' && 'Your berths, your scores, tonight\u2019s best fits.'}
        {user.role === 'conductor' && 'Bookings across your departures, by status, coach and route.'}
        {user.role === 'admin' && 'The whole board: every booking, coach and route on Nightline.'}
      </p>
      {state === 'loading' && <p className="muted mono" role="status">READING THE SIGNAL ROOM…</p>}
      {state === 'error' && <p className="error-box" role="alert">Could not load the dashboard: {error}</p>}
      {state === 'ready' && a && (
        <>
          <ul className="stat-list">
            <li className="stat-tile"><strong>{a.totalBookings}</strong><span>bookings in scope</span></li>
            <li className="stat-tile"><strong>{a.activeBookings}</strong><span>active bookings</span></li>
            <li className="stat-tile"><strong>{a.totalDepartures}</strong><span>departures in scope</span></li>
            <li className="stat-tile"><strong>{a.berthsOpen}</strong><span>berths open board-wide</span></li>
            <li className="stat-tile"><strong>{a.avgScore}/100</strong><span>average fit at booking</span></li>
            <li className="stat-tile"><strong>{inr(a.revenueInr)}</strong><span>booking value in scope</span></li>
          </ul>
          <div className="panel-grid">
            <Bars title="Bookings by status" data={a.byStatus} labelFor={(k) => STATUS_LABELS[k] || k} />
            <Bars title="Bookings by coach" data={a.byCoach} />
            <Bars title="Bookings by route" data={a.byRoute} />
            <Bars title="Bookings by departure city" data={a.byFromCity} />
          </div>
          <section className="panel paper" aria-label="Top Berth Fit departures">
            <h2>Top Berth Fit departures for you</h2>
            <ol className="top-list">
              {a.topDepartures.map((d) => (
                <li key={d.id}>
                  <Link to={`/departures/${d.id}`}>{d.title}</Link>
                  <span className="muted"> {d.fromCity} → {d.toCity} · {d.coachType} · {d.berthsLeft} berths · {inr(d.priceInr)}</span>
                  <span className="mono top-score">{d.score}/100</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
