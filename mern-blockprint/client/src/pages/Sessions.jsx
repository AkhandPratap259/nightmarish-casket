import React, { useEffect, useState } from 'react';
import { DIFFICULTIES, TECHNIQUES, techniqueLabel, sessionsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import SessionCard from '../components/SessionCard.jsx';

export default function Sessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ q: '', technique: '', difficulty: '', maxPrice: '', minBeds: '', sort: 'score' });
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '', location: '', technique: 'risograph', difficulty: 'foundation', startsAt: '',
    durationMinutes: 60, bedsTotal: 12, priceInr: 899, coverageIndex: 78, features: '', description: ''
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
        bedsTotal: Number(form.bedsTotal),
        priceInr: Number(form.priceInr),
        coverageIndex: Number(form.coverageIndex)
      });
      setNotice(`Session published: ${d.session.title}`);
      setShowCreate(false);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Sessions</h1>
      <p className="muted">
        {user ? `Scored for ${user.name} (${user.preferredTechnique}, ${user.comfortMinutes}-minute comfort).` : 'Guest scores — sign in for a personal Press Fit Score.'}
      </p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <form className="filter-bar" aria-label="Filter sessions" onSubmit={(e) => e.preventDefault()}>
        <label>Search
          <input type="search" value={filters.q} onChange={set('q')} placeholder="risograph, Bengaluru, fluoro…" />
        </label>
        <label>Technique
          <select value={filters.technique} onChange={set('technique')}>
            <option value="">All techniques</option>
            {TECHNIQUES.map((h) => <option key={h} value={h}>{techniqueLabel(h)}</option>)}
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
        <label>Min press beds
          <input type="number" min="0" value={filters.minBeds} onChange={set('minBeds')} placeholder="Any" />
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

      {(user?.role === 'printmaker' || user?.role === 'admin') && (
        <section className="panel">
          <button type="button" className="btn" aria-expanded={showCreate} onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? 'Close the form' : 'Publish a session'}
          </button>
          {showCreate && (
            <form className="form-grid" onSubmit={createSession}>
              <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label>Location<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
              <label>Technique
                <select value={form.technique} onChange={(e) => setForm({ ...form, technique: e.target.value })}>
                  {TECHNIQUES.map((h) => <option key={h} value={h}>{techniqueLabel(h)}</option>)}
                </select>
              </label>
              <label>Difficulty
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>Starts at<input required type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
              <label>Duration (minutes)<input required type="number" min="15" max="600" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></label>
              <label>Press beds<input required type="number" min="1" max="60" value={form.bedsTotal} onChange={(e) => setForm({ ...form, bedsTotal: e.target.value })} /></label>
              <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} /></label>
              <label>Ink-coverage index (0–100)<input required type="number" min="0" max="100" value={form.coverageIndex} onChange={(e) => setForm({ ...form, coverageIndex: e.target.value })} /></label>
              <label>Press kit (comma separated)<input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="two drums, fluoro pink" /></label>
              <label className="span-2">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <button type="submit" className="btn">Publish session</button>
            </form>
          )}
        </section>
      )}

      {!sessions && <p className="muted mono">INKING THE DRUMS…</p>}
      {sessions && sessions.length === 0 && !error && (
        <section className="panel empty-state">
          <h2>No sessions match</h2>
          <p className="muted">Try widening the price or clearing the technique filter — the press bed is out there.</p>
        </section>
      )}
      <div className="card-grid">
        {(sessions || []).map((w) => <SessionCard key={w._id} session={w} />)}
      </div>
    </main>
  );
}
