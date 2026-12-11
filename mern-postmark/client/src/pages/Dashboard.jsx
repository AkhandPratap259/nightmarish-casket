import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, inr, STATUS_LABELS, STATUS_ORDER } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    dashboardApi.analytics().then(setData).catch((e) => setError(e.message));
  }, []);
  const maxStatus = data ? Math.max(1, ...STATUS_ORDER.map((s) => data.byStatus[s] || 0)) : 1;
  const maxTheme = data && data.byTheme.length ? Math.max(1, ...data.byTheme.map((t) => t.count)) : 1;
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker">{user.name} · {user.role}</p>
      <h1>Dashboard</h1>
      {error && <p className="alert" role="alert">{error}</p>}
      {!data && !error && <p className="muted" role="status">Counting stamps…</p>}
      {data && (
        <>
          <dl className="stat-strip">
            <div><dt>Claims</dt><dd>{data.totals.claims}</dd></div>
            <div><dt>Delivered</dt><dd>{data.totals.delivered}</dd></div>
            <div><dt>In transit</dt><dd>{data.totals.inTransit}</dd></div>
            <div><dt>Open slots club-wide</dt><dd>{data.totals.openSlots}</dd></div>
            <div><dt>Postage committed</dt><dd>{inr(data.totals.postageInr)}</dd></div>
            <div><dt>Average match</dt><dd>{data.avgScore}/100</dd></div>
          </dl>
          <div className="dash-grid">
            <section className="paper-card" aria-label="Claims by status">
              <h2>Claims by status</h2>
              {STATUS_ORDER.map((s) => (
                <div key={s} className="bar-row">
                  <span>{STATUS_LABELS[s]}</span>
                  <span className="bar" aria-hidden="true"><span style={{ width: `${((data.byStatus[s] || 0) / maxStatus) * 100}%` }} /></span>
                  <strong>{data.byStatus[s] || 0}</strong>
                </div>
              ))}
            </section>
            <section className="paper-card" aria-label="Claims by theme">
              <h2>Claims by theme</h2>
              {data.byTheme.length === 0 && <p className="muted">No claims yet.</p>}
              {data.byTheme.map((t) => (
                <div key={t.theme} className="bar-row">
                  <span>{t.theme}</span>
                  <span className="bar bar-green" aria-hidden="true"><span style={{ width: `${(t.count / maxTheme) * 100}%` }} /></span>
                  <strong>{t.count}</strong>
                </div>
              ))}
            </section>
            <section className="paper-card" aria-label="Top matches">
              <h2>Your top matches</h2>
              <ol className="top-list">
                {data.topExchanges.map((ex) => (
                  <li key={ex.id}>
                    <Link to={`/exchanges/${ex.id}`}>{ex.title}</Link>
                    <span className="score-chip">{ex.score}/100</span>
                    <span className="muted">{ex.theme} · {ex.slotsLeft} slots</span>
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
