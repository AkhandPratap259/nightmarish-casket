import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import VisibilityBars from '../components/VisibilityBars.jsx';

export default function Dashboard() {
  const [stats, setStats] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.dashboard().then(setStats).catch((e) => setError(e.message)); }, []);
  if (error) return <main className="page wrap" id="main"><h1>Dashboard</h1><p className="error" role="alert">{error}</p><p><Link to="/login">Sign in</Link> to see your dashboard.</p></main>;
  if (!stats) return <main className="page wrap" id="main"><h1>Dashboard</h1><p role="status">Loading your sky…</p></main>;
  return (
    <main className="page wrap" id="main">
      <h1>Dashboard</h1>
      <p className="lede">Moon tonight: <strong>{stats.moon.phaseName}</strong> · {stats.moon.illumination}% lit · age {stats.moon.ageDays} days.</p>
      <div className="grid grid-3" style={{ marginTop: '1.5rem' }}>
        <div className="card"><p className="eyebrow">Catalogue</p><p className="stat-num">{stats.objectCount}</p><p className="lede">objects</p></div>
        <div className="card"><p className="eyebrow">Sessions</p><p className="stat-num">{stats.sessionCount}</p><p className="lede">{stats.upcomingSessions.length} upcoming</p></div>
        <div className="card"><p className="eyebrow">Logbook · Equipment</p><p className="stat-num">{stats.logCount} / {stats.equipmentCount}</p><p className="lede">observations / items</p></div>
      </div>
      <div className="grid grid-2" style={{ marginTop: '1.5rem' }}>
        <section className="card" aria-labelledby="vis-title"><h2 id="vis-title">Average visibility by month</h2><VisibilityBars data={stats.monthlyVisibility} /></section>
        <section className="card" aria-labelledby="top-title"><h2 id="top-title">Most observed</h2>
          {stats.topObserved.length === 0 ? <p className="lede">No logs yet — your first observation will appear here.</p> : (
            <ul>{stats.topObserved.map((t) => <li key={t.catalogueId}>{t.name} ({t.catalogueId}) — {t.count}×, avg rating {t.avgRating}/5</li>)}</ul>)}
          <h3 style={{ marginTop: '1.5rem' }}>Upcoming sessions</h3>
          {stats.upcomingSessions.length === 0 ? <p className="lede">Nothing planned yet.</p> : (
            <ul>{stats.upcomingSessions.map((s) => <li key={s._id}>{new Date(s.date).toLocaleString()} — {s.locationName} ({s.targets.length} targets)</li>)}</ul>)}
          <p style={{ marginTop: '1rem' }}><Link className="btn btn-primary" to="/sessions">Plan a session →</Link></p>
        </section>
      </div>
    </main>
  );
}
