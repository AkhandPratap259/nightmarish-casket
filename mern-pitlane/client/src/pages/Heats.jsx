import React, { useEffect, useState } from 'react';
import { DIFFICULTIES, KART_CLASSES, kartClassLabel, heatsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import HeatCard from '../components/HeatCard.jsx';

export default function Heats() {
  const { user } = useAuth();
  const [heats, setHeats] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ q: '', kartClass: '', difficulty: '', maxPrice: '', minKarts: '', sort: 'score' });
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '', location: '', kartClass: 'rookie', difficulty: 'novice', startsAt: '',
    durationMinutes: 30, kartsTotal: 12, priceInr: 899, gripIndex: 82, features: '', description: ''
  });

  function load(f = filters) {
    setError('');
    heatsApi.list(f)
      .then((d) => setHeats(d.heats))
      .catch((e) => { setError(e.message); setHeats([]); });
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters]);

  function set(key) {
    return (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  }
  async function createHeat(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await heatsApi.create({
        ...form,
        durationMinutes: Number(form.durationMinutes),
        kartsTotal: Number(form.kartsTotal),
        priceInr: Number(form.priceInr),
        gripIndex: Number(form.gripIndex)
      });
      setNotice(`Heat published: ${d.heat.title}`);
      setShowCreate(false);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Heats</h1>
      <p className="muted">
        {user ? `Scored for ${user.name} (${user.preferredClass}, ${user.comfortMinutes}-minute comfort).` : 'Guest scores — sign in for a personal Pit Fit Score.'}
      </p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <form className="filter-bar glass" aria-label="Filter heats" onSubmit={(e) => e.preventDefault()}>
        <label>Search
          <input type="search" value={filters.q} onChange={set('q')} placeholder="rookie, Bengaluru, telemetry…" />
        </label>
        <label>Kart class
          <select value={filters.kartClass} onChange={set('kartClass')}>
            <option value="">All kart classes</option>
            {KART_CLASSES.map((h) => <option key={h} value={h}>{kartClassLabel(h)}</option>)}
          </select>
        </label>
        <label>Difficulty
          <select value={filters.difficulty} onChange={set('difficulty')}>
            <option value="">Any difficulty</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label>Max price (₹)
          <input type="number" min="0" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
        </label>
        <label>Min karts
          <input type="number" min="0" value={filters.minKarts} onChange={set('minKarts')} placeholder="Any" />
        </label>
        <label>Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Best fit</option>
            <option value="price">Price, low first</option>
            <option value="start">Start time</option>
          </select>
        </label>
      </form>

      {(user?.role === 'marshal' || user?.role === 'admin') && (
        <section className="panel glass">
          <button type="button" className="btn" aria-expanded={showCreate} onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? 'Close the form' : 'Lead a heat'}
          </button>
          {showCreate && (
            <form className="form-grid" onSubmit={createHeat}>
              <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label>Location<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
              <label>Kart class
                <select value={form.kartClass} onChange={(e) => setForm({ ...form, kartClass: e.target.value })}>
                  {KART_CLASSES.map((h) => <option key={h} value={h}>{kartClassLabel(h)}</option>)}
                </select>
              </label>
              <label>Difficulty
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>Starts at<input required type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
              <label>Duration (minutes)<input required type="number" min="15" max="600" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></label>
              <label>Karts<input required type="number" min="1" max="60" value={form.kartsTotal} onChange={(e) => setForm({ ...form, kartsTotal: e.target.value })} /></label>
              <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} /></label>
              <label>Grip index (0–100)<input required type="number" min="0" max="5" step="0.05" value={form.gripIndex} onChange={(e) => setForm({ ...form, gripIndex: e.target.value })} /></label>
              <label>Track features (comma separated)<input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="floodlights, telemetry" /></label>
              <label className="span-2">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <button type="submit" className="btn">Publish heat</button>
            </form>
          )}
        </section>
      )}

      {!heats && <p className="muted mono">READING THE TIMING SCREEN…</p>}
      {heats && heats.length === 0 && !error && (
        <section className="glass panel empty-state">
          <h2>No heats match</h2>
          <p className="muted">Try widening the price or clearing the kart-class filter — the grid is out there.</p>
        </section>
      )}
      <div className="card-grid">
        {(heats || []).map((w) => <HeatCard key={w._id} heat={w} />)}
      </div>
    </main>
  );
}
