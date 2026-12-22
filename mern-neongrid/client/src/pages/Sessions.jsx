import React, { useEffect, useState } from 'react';
import { DIFFICULTIES, GENRES, genreLabel, sessionsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import SessionCard from '../components/SessionCard.jsx';

export default function Sessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ q: '', genre: '', difficulty: '', maxPrice: '', minStations: '', sort: 'score' });
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '', location: '', genre: 'racing', difficulty: 'newcomer', startsAt: '',
    durationMinutes: 90, stationsTotal: 8, priceInr: 499, cabinetIndex: 52, features: '', description: ''
  });

  function load(f = filters) {
    setError('');
    sessionsApi.list(f)
      .then((d) => setSessions(d.sessions))
      .catch((e) => { setError(e.message); setSessions([]); });
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters]);

  function set(key) {
    return (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  }
  async function createSession(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await sessionsApi.create({
        ...form,
        durationMinutes: Number(form.durationMinutes),
        stationsTotal: Number(form.stationsTotal),
        priceInr: Number(form.priceInr),
        cabinetIndex: Number(form.cabinetIndex)
      });
      setNotice(`Arcade night published: ${d.session.title}`);
      setShowCreate(false);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Arcade nights</h1>
      <p className="muted">
        {user ? `Scored for ${user.name} (${user.preferredGenre}, ${user.comfortMinutes}-minute comfort).` : 'Guest scores — sign in for a personal Cabinet Fit Score.'}
      </p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <form className="filter-bar" aria-label="Filter arcade nights" onSubmit={(e) => e.preventDefault()}>
        <label>Search
          <input type="search" value={filters.q} onChange={set('q')} placeholder="racing, Bengaluru, CRT…" />
        </label>
        <label>Genre
          <select value={filters.genre} onChange={set('genre')}>
            <option value="">All genres</option>
            {GENRES.map((h) => <option key={h} value={h}>{genreLabel(h)}</option>)}
          </select>
        </label>
        <label>Audience
          <select value={filters.difficulty} onChange={set('difficulty')}>
            <option value="">Any audience</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label>Max price (₹)
          <input type="number" min="0" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
        </label>
        <label>Min stations
          <input type="number" min="0" value={filters.minStations} onChange={set('minStations')} placeholder="Any" />
        </label>
        <label>Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Best fit</option>
            <option value="price">Price, low first</option>
            <option value="start">Start time</option>
            <option value="duration">Duration, short first</option>
          </select>
        </label>
      </form>

      {(user?.role === 'host' || user?.role === 'admin') && (
        <section className="panel">
          <button type="button" className="btn" aria-expanded={showCreate} onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? 'Close the form' : 'Publish an arcade night'}
          </button>
          {showCreate && (
            <form className="form-grid" onSubmit={createSession}>
              <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label>Location<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
              <label>Genre
                <select value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })}>
                  {GENRES.map((h) => <option key={h} value={h}>{genreLabel(h)}</option>)}
                </select>
              </label>
              <label>Audience
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>Starts at<input required type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
              <label>Duration (minutes)<input required type="number" min="15" max="600" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></label>
              <label>Stations<input required type="number" min="1" max="60" value={form.stationsTotal} onChange={(e) => setForm({ ...form, stationsTotal: e.target.value })} /></label>
              <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} /></label>
              <label>Cabinet-condition index (0–100)<input required type="number" min="0" max="100" value={form.cabinetIndex} onChange={(e) => setForm({ ...form, cabinetIndex: e.target.value })} /></label>
              <label>Line-up (comma separated)<input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="CRT cabinet, synth set" /></label>
              <label className="span-2">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <button type="submit" className="btn">Publish arcade night</button>
            </form>
          )}
        </section>
      )}

      {!sessions && <p className="muted mono">WARMING UP THE CRT…</p>}
      {sessions && sessions.length === 0 && !error && (
        <section className="panel empty-state">
          <h2>No sessions match</h2>
          <p className="muted">Try widening the price or clearing the genre filter — the station is out there.</p>
        </section>
      )}
      <div className="card-grid">
        {(sessions || []).map((w) => <SessionCard key={w._id} session={w} />)}
      </div>
    </main>
  );
}
