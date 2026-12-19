import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, sessionsApi, techniqueLabel, inr, STATUS_LABELS, TECHNIQUES, DIFFICULTIES } from '../api.js';
import { useAuth } from '../App.jsx';

function Bars({ title, data, labelFn }) {
  const entries = Object.entries(data || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <section className="panel">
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
  const { user } = useAuth();
  const [a, setA] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mine, setMine] = useState([]);
  const [form, setForm] = useState({
    title: '', location: '', technique: 'risograph', difficulty: 'foundation', startsAt: '',
    durationMinutes: 60, bedsTotal: 12, priceInr: 899, coverageIndex: 78, features: '', description: ''
  });
  const canPublish = user?.role === 'printmaker' || user?.role === 'admin';

  const load = useCallback(() => {
    dashboardApi.analytics().then((d) => setA(d.analytics)).catch((e) => setError(e.message));
    if (canPublish) {
      sessionsApi.list({ sort: 'start' })
        .then((d) => setMine(d.sessions.filter((s) => user.role === 'admin' || s.printmaker?.id === user.id)))
        .catch(() => {});
    }
  }, [canPublish, user]);
  useEffect(load, [load]);

  async function publish(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const d = await sessionsApi.create({
        ...form,
        durationMinutes: Number(form.durationMinutes), bedsTotal: Number(form.bedsTotal),
        priceInr: Number(form.priceInr), coverageIndex: Number(form.coverageIndex)
      });
      setNotice(`Session published: ${d.session.title}`);
      load();
    } catch (err) { setError(err.message); }
  }
  async function cancelOwn(id, title) {
    setError(''); setNotice('');
    try { await sessionsApi.cancel(id); setNotice(`Session cancelled: ${title}`); load(); }
    catch (err) { setError(err.message); }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Dashboard</h1>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!a && !error && <p className="muted mono">INKING THE DRUMS…</p>}
      {a && (
        <>
          <p className="muted">Scoped to your role ({a.role}): {a.role === 'admin' ? 'every booking' : a.role === 'printmaker' ? 'bookings on your sessions' : 'your bookings'}.</p>
          <div className="stat-grid">
            <div className="stat-tile"><strong>{a.totalBookings}</strong><span>bookings</span></div>
            <div className="stat-tile"><strong>{a.activeBookings}</strong><span>active bookings</span></div>
            <div className="stat-tile"><strong>{a.totalSessions}</strong><span>sessions in scope</span></div>
            <div className="stat-tile"><strong>{a.bedsOpen}</strong><span>press beds open</span></div>
            <div className="stat-tile"><strong>{inr(a.revenueInr)}</strong><span>booking value</span></div>
            <div className="stat-tile"><strong>{a.avgScore}/100</strong><span>average fit at booking</span></div>
          </div>
          <div className="panel-grid">
            <Bars title="Bookings by status" data={a.byStatus} labelFn={(k) => STATUS_LABELS[k] || k} />
            <Bars title="Bookings by technique" data={a.byTechnique} labelFn={techniqueLabel} />
            <Bars title="Bookings by difficulty" data={a.byDifficulty} />
            <Bars title="Bookings by location" data={a.byLocation} />
            <section className="panel">
              <h2>Top fits for you</h2>
              <ol className="top-list">
                {(a.topSessions || []).map((w) => (
                  <li key={w.id}>
                    <Link to={`/sessions/${w.id}`}>{w.title}</Link>
                    <span className="muted"> · {w.location} · coverage {w.coverageIndex} · {w.score}/100</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}
      {canPublish && (
        <section className="panel" style={{ marginTop: 22 }}>
          <h2>Publish a press session</h2>
          <form className="form-grid" onSubmit={publish}>
            <label>Title<input required value={form.title} onChange={set('title')} /></label>
            <label>Location<input required value={form.location} onChange={set('location')} /></label>
            <label>Technique
              <select value={form.technique} onChange={set('technique')}>
                {TECHNIQUES.map((t) => <option key={t} value={t}>{techniqueLabel(t)}</option>)}
              </select>
            </label>
            <label>Difficulty
              <select value={form.difficulty} onChange={set('difficulty')}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label>Starts at<input required type="datetime-local" value={form.startsAt} onChange={set('startsAt')} /></label>
            <label>Duration (minutes)<input required type="number" min="15" max="600" value={form.durationMinutes} onChange={set('durationMinutes')} /></label>
            <label>Press beds<input required type="number" min="1" max="60" value={form.bedsTotal} onChange={set('bedsTotal')} /></label>
            <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={set('priceInr')} /></label>
            <label>Ink-coverage index (0–100)<input required type="number" min="0" max="100" value={form.coverageIndex} onChange={set('coverageIndex')} /></label>
            <label>Press kit (comma separated)<input value={form.features} onChange={set('features')} placeholder="two drums, fluoro pink" /></label>
            <label className="span-2">Description<textarea value={form.description} onChange={set('description')} /></label>
            <button type="submit" className="btn">Publish session</button>
          </form>
          <h2 style={{ marginTop: 26 }}>Your sessions</h2>
          {mine.length === 0 && <p className="muted">No active sessions of yours yet.</p>}
          <ul className="top-list">
            {mine.map((s) => (
              <li key={s._id}>
                <Link to={`/sessions/${s._id}`}>{s.title}</Link>
                <span className="muted"> · {s.bedsLeft}/{s.bedsTotal} beds · {inr(s.priceInr)} </span>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => cancelOwn(s._id, s.title)}>Cancel session</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
