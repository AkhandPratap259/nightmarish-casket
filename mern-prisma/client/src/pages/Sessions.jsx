import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { sessionsApi, inr, fmtDate, fmtTime, TECHNIQUES, LEVELS } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import { useAuth } from '../App.jsx';

export default function Sessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ technique: '', city: '', level: '', maxPrice: '', minStations: '', sort: 'score' });
  const [form, setForm] = useState({ title: '', technique: TECHNIQUES[0], description: '', city: '', level: 'All levels', palette: '', stationsTotal: 6, priceInr: 1499, startsAt: '', durationMins: 120 });

  const load = useCallback(() => {
    sessionsApi.list(filters)
      .then((d) => { setSessions(d.sessions); setError(''); })
      .catch((e) => setError(e.message));
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const setFormField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function createSession(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await sessionsApi.create({
        ...form,
        stationsTotal: Number(form.stationsTotal),
        priceInr: Number(form.priceInr),
        durationMins: Number(form.durationMins),
        palette: form.palette.split(',').map((c) => c.trim()).filter(Boolean),
        startsAt: new Date(form.startsAt).toISOString()
      });
      setNotice(`Session published: ${d.session.title}`);
      setForm((f) => ({ ...f, title: '', description: '', startsAt: '' }));
      load();
    } catch (err) { setError(err.message); }
  }

  const cities = [...new Set(sessions.map((s) => s.city))];

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">Torch &amp; kiln board</p>
      <h1>Sessions</h1>
      <p className="muted section-lede">Sorted by Studio Fit Score unless you choose otherwise. Sign in and the score is computed against your techniques, level and colours.</p>

      <form className="filter-bar glass-card" onSubmit={(e) => e.preventDefault()} aria-label="Filter sessions">
        <label>Technique
          <select value={filters.technique} onChange={set('technique')}>
            <option value="">All techniques</option>
            {TECHNIQUES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>City
          <select value={filters.city} onChange={set('city')}>
            <option value="">All cities</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>Level
          <select value={filters.level} onChange={set('level')}>
            <option value="">All levels</option>
            {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        <label>Max price (₹)
          <input type="number" min="0" inputMode="numeric" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
        </label>
        <label>Min stations
          <input type="number" min="0" inputMode="numeric" value={filters.minStations} onChange={set('minStations')} placeholder="Any" />
        </label>
        <label>Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Best fit</option>
            <option value="price">Lowest price</option>
            <option value="soonest">Soonest first</option>
          </select>
        </label>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setFilters({ technique: '', city: '', level: '', maxPrice: '', minStations: '', sort: 'score' })}>Clear filters</button>
      </form>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted" role="status">{sessions.length} session{sessions.length === 1 ? '' : 's'} on the board</p>

      <div className="card-grid">
        {sessions.map((s) => (
          <article key={s.id} className="session-card glass-card">
            <div className="card-top">
              <span className="chip">{s.technique}</span>
              <ScoreGauge score={s.score} size="sm" />
            </div>
            <h2 className="card-title"><Link to={`/sessions/${s.id}`}>{s.title}</Link></h2>
            <p className="muted">{s.city} · {fmtDate(s.startsAt)} {fmtTime(s.startsAt)} · {s.durationMins} min · {s.level}</p>
            <p className="palette-row">{(s.palette || []).map((c) => <span key={c} className={`swatch sw-${c}`} title={c} aria-label={c} />)}<span className="muted">{(s.palette || []).join(' · ')}</span></p>
            <p className="muted">With {s.host?.name}{s.host?.ratingCount ? ` · ★ ${s.host.ratingAvg.toFixed(1)} (${s.host.ratingCount})` : ''}</p>
            <p className="card-foot"><strong>{inr(s.priceInr)}</strong><span>{s.stationsLeft} of {s.stationsTotal} stations left</span></p>
          </article>
        ))}
      </div>
      {sessions.length === 0 && !error && (
        <div className="empty glass-card">
          <h2>No sessions match</h2>
          <p>Loosen a filter — the furnace is still warm.</p>
        </div>
      )}

      {user && (user.role === 'host' || user.role === 'admin') && (
        <section className="glass-card form-card" aria-labelledby="open-session">
          <h2 id="open-session">Open a new session</h2>
          <form onSubmit={createSession} className="form-grid">
            <label>Title<input required value={form.title} onChange={setFormField('title')} placeholder="First beads at the torch" /></label>
            <label>Technique
              <select value={form.technique} onChange={setFormField('technique')}>
                {TECHNIQUES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label>City<input required value={form.city} onChange={setFormField('city')} placeholder="Lucknow" /></label>
            <label>Level
              <select value={form.level} onChange={setFormField('level')}>
                {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
            <label>Palette (comma separated)<input value={form.palette} onChange={setFormField('palette')} placeholder="teal, amber, ivory" /></label>
            <label>Stations<input type="number" min="1" max="24" required value={form.stationsTotal} onChange={setFormField('stationsTotal')} /></label>
            <label>Price (₹)<input type="number" min="0" required value={form.priceInr} onChange={setFormField('priceInr')} /></label>
            <label>Duration (minutes)<input type="number" min="30" max="480" required value={form.durationMins} onChange={setFormField('durationMins')} /></label>
            <label>Starts at<input type="datetime-local" required value={form.startsAt} onChange={setFormField('startsAt')} /></label>
            <label className="span-2">Description<textarea rows="3" value={form.description} onChange={setFormField('description')} placeholder="What will makers shape, and what should they bring?" /></label>
            <button type="submit" className="btn">Publish session</button>
          </form>
        </section>
      )}
    </main>
  );
}
