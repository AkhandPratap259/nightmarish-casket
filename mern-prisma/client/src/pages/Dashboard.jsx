import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, inr, STATUS_LABELS, STATUS_ORDER } from '../api.js';
import { useAuth } from '../App.jsx';

function Bars({ rows, max }) {
  return (
    <ul className="bar-list">
      {rows.map((r) => (
        <li key={r.label} className="bar-row">
          <span className="bar-label">{r.label}</span>
          <span className="bar-track" aria-hidden="true"><span style={{ width: `${max ? (r.count / max) * 100 : 0}%` }} /></span>
          <span className="bar-count">{r.count}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    dashboardApi.analytics().then(setData).catch((e) => setError(e.message));
  }, []);
  if (!data && !error) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Reading the furnace log…</p></main>;
  if (!data) return <main id="main" className="wrap page" tabIndex={-1}><h1>Dashboard</h1><p className="error" role="alert">{error}</p></main>;

  const statusRows = STATUS_ORDER.map((s) => ({ label: STATUS_LABELS[s], count: data.byStatus[s] || 0 }));
  const techniqueRows = data.byTechnique.map((t) => ({ label: t.technique, count: t.count }));
  const stats = [
    { label: user.role === 'member' ? 'My bookings' : 'Bookings', value: data.totals.bookings },
    { label: 'Ready to collect', value: data.totals.ready },
    { label: 'Shaped / annealing', value: data.totals.inAnnealer },
    { label: user.role === 'host' ? 'My sessions' : 'Sessions', value: data.totals.sessions },
    { label: 'Stations open', value: data.totals.openStations },
    { label: user.role === 'member' ? 'Spent' : 'Booked value', value: inr(data.totals.spendInr) }
  ];

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">{user.name} · {user.role}</p>
      <h1>Dashboard</h1>
      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className="stat-card glass-card">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <section className="glass-card detail-card" aria-label="Bookings by status">
          <h2>Pipeline</h2>
          <Bars rows={statusRows} max={Math.max(1, ...statusRows.map((r) => r.count))} />
        </section>
        <section className="glass-card detail-card" aria-label="Bookings by technique">
          <h2>By technique</h2>
          {techniqueRows.length ? <Bars rows={techniqueRows} max={Math.max(1, ...techniqueRows.map((r) => r.count))} /> : <p className="muted">No bookings yet.</p>}
        </section>
        <section className="glass-card detail-card" aria-label="Top fitting sessions">
          <h2>Top fits for you</h2>
          <p className="muted">Average fit across open sessions: {data.avgScore}/100</p>
          <ol className="top-list">
            {data.topSessions.map((s) => (
              <li key={s.id}>
                <Link to={`/sessions/${s.id}`}>{s.title}</Link>
                <span className="muted"> {s.technique} · {s.stationsLeft} left</span>
                <strong className="top-score">{s.score}</strong>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
