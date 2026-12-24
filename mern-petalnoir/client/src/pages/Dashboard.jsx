import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, sessionsApi, styleLabel, inr, STATUS_LABELS, GENRES, DIFFICULTIES } from '../api.js';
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
    title: '', location: '', style: 'romantic', difficulty: 'newcomer', startsAt: '',
    durationMinutes: 96, seatsTotal: 24, priceInr: 349, freshnessIndex: 85, features: '', description: ''
  });
  const canPublish = user?.role === 'florist' || user?.role === 'admin';

  const load = useCallback(() => {
    dashboardApi.analytics().then((d) => setA(d.analytics)).catch((e) => setError(e.message));
    if (canPublish) {
      sessionsApi.list({ sort: 'start' })
        .then((d) => setMine(d.sessions.filter((s) => user.role === 'admin' || s.florist?.id === user.id)))
        .catch(() => {});
    }
  }, [canPublish, user]);
  useEffect(load, [load]);

  async function publish(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      const d = await sessionsApi.create({
        ...form,
        durationMinutes: Number(form.durationMinutes), seatsTotal: Number(form.seatsTotal),
        priceInr: Number(form.priceInr), freshnessIndex: Number(form.freshnessIndex)
      });
      setNotice(`Workshop published: ${d.session.title}`);
      load();
    } catch (err) { setError(err.message); }
  }
  async function cancelOwn(id, title) {
    setError(''); setNotice('');
    try { await sessionsApi.cancel(id); setNotice(`Workshop cancelled: ${title}`); load(); }
    catch (err) { setError(err.message); }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Dashboard</h1>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!a && !error && <p className="muted mono">CUTTING FRESH STEMS…</p>}
      {a && (
        <>
          <p className="muted">Scoped to your role ({a.role}): {a.role === 'admin' ? 'every booking' : a.role === 'florist' ? 'bookings on your workshops' : 'your bookings'}.</p>
          <div className="stat-grid">
            <div className="stat-tile"><strong>{a.totalBookings}</strong><span>bookings</span></div>
            <div className="stat-tile"><strong>{a.activeBookings}</strong><span>active bookings</span></div>
            <div className="stat-tile"><strong>{a.totalSessions}</strong><span>workshops in scope</span></div>
            <div className="stat-tile"><strong>{a.seatsOpen}</strong><span>seats open</span></div>
            <div className="stat-tile"><strong>{inr(a.revenueInr)}</strong><span>booking value</span></div>
            <div className="stat-tile"><strong>{a.avgScore}/100</strong><span>average fit at booking</span></div>
          </div>
          <div className="panel-grid">
            <Bars title="Bookings by status" data={a.byStatus} labelFn={(k) => STATUS_LABELS[k] || k} />
            <Bars title="Bookings by style" data={a.byStyle} labelFn={styleLabel} />
            <Bars title="Bookings by audience" data={a.byDifficulty} />
            <Bars title="Bookings by location" data={a.byLocation} />
            <section className="panel">
              <h2>Top fits for you</h2>
              <ol className="top-list">
                {(a.topSessions || []).map((w) => (
                  <li key={w.id}>
                    <Link to={`/sessions/${w.id}`}>{w.title}</Link>
                    <span className="muted"> · {w.location} · bouquet condition {w.freshnessIndex} · {w.score}/100</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}
      {canPublish && (
        <section className="panel" style={{ marginTop: 22 }}>
          <h2>Publish a workshop</h2>
          <form className="form-grid" onSubmit={publish}>
            <label>Title<input required value={form.title} onChange={set('title')} /></label>
            <label>Location<input required value={form.location} onChange={set('location')} /></label>
            <label>Style
              <select value={form.style} onChange={set('style')}>
                {GENRES.map((t) => <option key={t} value={t}>{styleLabel(t)}</option>)}
              </select>
            </label>
            <label>Audience
              <select value={form.difficulty} onChange={set('difficulty')}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label>Starts at<input required type="datetime-local" value={form.startsAt} onChange={set('startsAt')} /></label>
            <label>Duration (minutes)<input required type="number" min="15" max="600" value={form.durationMinutes} onChange={set('durationMinutes')} /></label>
            <label>Seats<input required type="number" min="1" max="60" value={form.seatsTotal} onChange={set('seatsTotal')} /></label>
            <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={set('priceInr')} /></label>
            <label>Stem-freshness index (0–100)<input required type="number" min="0" max="100" value={form.freshnessIndex} onChange={set('freshnessIndex')} /></label>
            <label>Includes (comma separated)<input value={form.features} onChange={set('features')} placeholder="garden roses, silk ribbon" /></label>
            <label className="span-2">Description<textarea value={form.description} onChange={set('description')} /></label>
            <button type="submit" className="btn">Publish workshop</button>
          </form>
          <h2 style={{ marginTop: 26 }}>Your workshops</h2>
          {mine.length === 0 && <p className="muted">No active workshops of yours yet.</p>}
          <ul className="top-list">
            {mine.map((s) => (
              <li key={s._id}>
                <Link to={`/sessions/${s._id}`}>{s.title}</Link>
                <span className="muted"> · {s.seatsLeft}/{s.seatsTotal} seats · {inr(s.priceInr)} </span>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => cancelOwn(s._id, s.title)}>Cancel workshop</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
