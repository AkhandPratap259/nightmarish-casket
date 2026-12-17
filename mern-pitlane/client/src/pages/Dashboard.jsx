import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, kartClassLabel, inr, STATUS_LABELS } from '../api.js';

function Bars({ title, data, labelFn }) {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className="panel glass">
      <h2>{title}</h2>
      {entries.length === 0 && <p className="muted">Nothing yet.</p>}
      {entries.map(([k, v]) => (
        <div key={k} className="bar-row">
          <span className="bar-label">{labelFn ? labelFn(k) : k}</span>
          <span className="bar-track" aria-hidden="true"><span style={{ width: `${(v / max) * 100}%` }} /></span>
          <span className="bar-value">{v}</span>
        </div>
      ))}
    </section>
  );
}

export default function Dashboard() {
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    dashboardApi.analytics()
      .then((d) => setA(d.analytics))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Dashboard</h1>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!a && !error && <p className="muted mono">READING THE TIMING SCREEN…</p>}
      {a && (
        <>
          <p className="muted">Scoped to your role ({a.role}): {a.role === 'admin' ? 'every booking' : a.role === 'marshal' ? 'bookings on your heats' : 'your bookings'}.</p>
          <div className="stat-grid">
            <div className="stat-tile glass"><strong>{a.totalBookings}</strong><span>bookings</span></div>
            <div className="stat-tile glass"><strong>{a.activeBookings}</strong><span>active bookings</span></div>
            <div className="stat-tile glass"><strong>{a.totalHeats}</strong><span>heats in scope</span></div>
            <div className="stat-tile glass"><strong>{a.kartsOpen}</strong><span>karts open</span></div>
            <div className="stat-tile glass"><strong>{inr(a.revenueInr)}</strong><span>booking value</span></div>
            <div className="stat-tile glass"><strong>{a.avgScore}/100</strong><span>average fit at booking</span></div>
          </div>
          <div className="panel-grid">
            <Bars title="Bookings by status" data={a.byStatus} labelFn={(k) => STATUS_LABELS[k] || k} />
            <Bars title="Bookings by kart class" data={a.byKartClass} labelFn={kartClassLabel} />
            <Bars title="Bookings by difficulty" data={a.byDifficulty} />
            <Bars title="Bookings by location" data={a.byLocation} />
            <section className="panel glass">
              <h2>Top fits for you</h2>
              <ol className="top-list">
                {(a.topHeats || []).map((w) => (
                  <li key={w.id}>
                    <Link to={`/heats/${w.id}`}>{w.title}</Link>
                    <span className="muted"> · {w.location} · grip index {w.gripIndex} · {w.score}/100</span>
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
