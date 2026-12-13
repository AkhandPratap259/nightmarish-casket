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
  if (!data && !error) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Reading the trail log…</p></main>;
  if (!data) return <main id="main" className="wrap page" tabIndex={-1}><h1>Dashboard</h1><p className="error" role="alert">{error}</p></main>;

  const statusRows = STATUS_ORDER.map((s) => ({ label: STATUS_LABELS[s], count: data.byStatus[s] || 0 }));
  const terrainRows = data.byTerrain.map((t) => ({ label: t.terrain, count: t.count }));
  const difficultyRows = data.byDifficulty.map((t) => ({ label: t.difficulty, count: t.count }));
  const stats = [
    { label: user.role === 'member' ? 'My bookings' : 'Bookings', value: data.totals.bookings },
    { label: 'Completed', value: data.totals.completed },
    { label: 'Briefed / on trail', value: data.totals.onTrail },
    { label: user.role === 'host' ? 'My hikes' : 'Hikes', value: data.totals.hikes },
    { label: 'Spots open', value: data.totals.openSpots },
    { label: user.role === 'member' ? 'Spent' : 'Booked value', value: inr(data.totals.spendInr) }
  ];

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">{user.name} · {user.role}</p>
      <h1>Dashboard</h1>
      <div className="stat-grid">
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </div>
      <div className="dash-grid">
        <section className="detail-card" aria-label="Bookings by status">
          <h2>Pipeline</h2>
          <Bars rows={statusRows} max={Math.max(1, ...statusRows.map((r) => r.count))} />
        </section>
        <section className="detail-card" aria-label="Bookings by terrain">
          <h2>By terrain</h2>
          {terrainRows.length ? <Bars rows={terrainRows} max={Math.max(1, ...terrainRows.map((r) => r.count))} /> : <p className="muted">No bookings yet.</p>}
        </section>
        <section className="detail-card" aria-label="Bookings by difficulty">
          <h2>By difficulty</h2>
          {difficultyRows.length ? <Bars rows={difficultyRows} max={Math.max(1, ...difficultyRows.map((r) => r.count))} /> : <p className="muted">No bookings yet.</p>}
        </section>
        <section className="detail-card" aria-label="Top fitting hikes">
          <h2>Top fits for you</h2>
          <p className="muted">Average fit across open hikes: {data.avgScore}/100</p>
          <ol className="top-list">
            {data.topHikes.map((h) => (
              <li key={h.id}>
                <Link to={`/hikes/${h.id}`}>{h.title}</Link>
                <span className="muted"> {h.terrain} · {h.spotsLeft} left</span>
                <strong className="top-score">{h.score}</strong>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
