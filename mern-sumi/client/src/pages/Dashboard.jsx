import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, inr, STATUS_LABELS } from '../api.js';
import { useAuth } from '../App.jsx';

function Bars({ title, data, labelFor = (k) => k }) {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className="tile panel" aria-label={title}>
      <h2 className="tile-title">{title}</h2>
      {entries.length === 0 && <p className="muted">No data yet.</p>}
      <ul className="bar-list">
        {entries.map(([k, v]) => (
          <li key={k} className="bar-row">
            <span className="bar-label">{labelFor(k)}</span>
            <span className="bar-track" aria-hidden="true"><span style={{ width: `${(v / max) * 100}%` }} /></span>
            <span className="bar-value">{v}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    dashboardApi.analytics().then((d) => setA(d.analytics)).catch((e) => setError(e.message));
  }, []);
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">Command centre · {user?.role}</p>
      <h1>Studio dashboard</h1>
      <p className="lede">Scoped to your role: members see their seats, instructors their sessions, admin the whole studio.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {!a && !error && <p className="muted">Loading the command centre…</p>}
      {a && (
        <>
          <div className="stat-grid">
            <div className="tile stat-tile"><strong>{a.totalBookings}</strong><span>bookings</span></div>
            <div className="tile stat-tile"><strong>{a.activeBookings}</strong><span>active</span></div>
            <div className="tile stat-tile"><strong>{a.totalSessions}</strong><span>sessions in scope</span></div>
            <div className="tile stat-tile"><strong>{a.seatsOpen}</strong><span>seats open studio-wide</span></div>
            <div className="tile stat-tile"><strong>{a.avgScore}/100</strong><span>average fit at booking</span></div>
            <div className="tile stat-tile"><strong>{inr(a.revenueInr)}</strong><span>booking value</span></div>
          </div>
          <div className="panel-grid">
            <Bars title="Bookings by status" data={a.byStatus} labelFor={(k) => STATUS_LABELS[k] || k} />
            <Bars title="Bookings by script" data={a.byScript} />
            <Bars title="Bookings by level" data={a.byLevel} />
            <section className="tile panel" aria-label="Top stroke fits">
              <h2 className="tile-title">Top stroke fits for you</h2>
              <ol className="top-list">
                {a.topSessions.map((s) => (
                  <li key={s.id}>
                    <Link to={`/sessions/${s.id}`}>{s.title}</Link>
                    <span className="muted"> {s.script} · {s.city} · {s.seatsLeft} seats · {inr(s.priceInr)}</span>
                    <strong className="top-score">{s.score}</strong>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
