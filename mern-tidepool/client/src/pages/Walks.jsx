import React, { useEffect, useState } from 'react';
import { DIFFICULTIES, HABITATS, habitatLabel, walksApi } from '../api.js';
import { useAuth } from '../App.jsx';
import WalkCard from '../components/WalkCard.jsx';

export default function Walks() {
  const { user } = useAuth();
  const [walks, setWalks] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ q: '', habitat: '', difficulty: '', maxPrice: '', minSpots: '', sort: 'score' });
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '', location: '', habitat: 'rockpool', difficulty: 'gentle', startsAt: '',
    durationMinutes: 90, spotsTotal: 10, priceInr: 650, tideHeightM: 0.5, speciesFocus: '', description: ''
  });

  function load(f = filters) {
    setError('');
    walksApi.list(f)
      .then((d) => setWalks(d.walks))
      .catch((e) => { setError(e.message); setWalks([]); });
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filters]);

  function set(key) {
    return (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  }
  async function createWalk(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await walksApi.create({
        ...form,
        durationMinutes: Number(form.durationMinutes),
        spotsTotal: Number(form.spotsTotal),
        priceInr: Number(form.priceInr),
        tideHeightM: Number(form.tideHeightM)
      });
      setNotice(`Walk published: ${d.walk.title}`);
      setShowCreate(false);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>Walks</h1>
      <p className="muted">
        {user ? `Scored for ${user.name} (${user.preferredHabitat}, ${user.comfortMinutes}-minute comfort).` : 'Guest scores — sign in for a personal Tide Fit Score.'}
      </p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <form className="filter-bar glass" aria-label="Filter walks" onSubmit={(e) => e.preventDefault()}>
        <label>Search
          <input type="search" value={filters.q} onChange={set('q')} placeholder="pool, Kochi, crabs…" />
        </label>
        <label>Habitat
          <select value={filters.habitat} onChange={set('habitat')}>
            <option value="">All habitats</option>
            {HABITATS.map((h) => <option key={h} value={h}>{habitatLabel(h)}</option>)}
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
        <label>Min spots
          <input type="number" min="0" value={filters.minSpots} onChange={set('minSpots')} placeholder="Any" />
        </label>
        <label>Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Best fit</option>
            <option value="price">Price, low first</option>
            <option value="start">Start time</option>
          </select>
        </label>
      </form>

      {(user?.role === 'guide' || user?.role === 'admin') && (
        <section className="panel glass">
          <button type="button" className="btn" aria-expanded={showCreate} onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? 'Close the form' : 'Lead a walk'}
          </button>
          {showCreate && (
            <form className="form-grid" onSubmit={createWalk}>
              <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label>Location<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
              <label>Habitat
                <select value={form.habitat} onChange={(e) => setForm({ ...form, habitat: e.target.value })}>
                  {HABITATS.map((h) => <option key={h} value={h}>{habitatLabel(h)}</option>)}
                </select>
              </label>
              <label>Difficulty
                <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>Starts at<input required type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></label>
              <label>Duration (minutes)<input required type="number" min="15" max="600" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></label>
              <label>Spots<input required type="number" min="1" max="60" value={form.spotsTotal} onChange={(e) => setForm({ ...form, spotsTotal: e.target.value })} /></label>
              <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} /></label>
              <label>Tide height (m)<input required type="number" min="0" max="5" step="0.05" value={form.tideHeightM} onChange={(e) => setForm({ ...form, tideHeightM: e.target.value })} /></label>
              <label>Species focus (comma separated)<input value={form.speciesFocus} onChange={(e) => setForm({ ...form, speciesFocus: e.target.value })} placeholder="hermit crabs, anemones" /></label>
              <label className="span-2">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <button type="submit" className="btn">Publish walk</button>
            </form>
          )}
        </section>
      )}

      {!walks && <p className="muted mono">READING THE TIDE TABLE…</p>}
      {walks && walks.length === 0 && !error && (
        <section className="glass panel empty-state">
          <h2>No walks match</h2>
          <p className="muted">Try widening the price or clearing the habitat filter — the pools are out there.</p>
        </section>
      )}
      <div className="card-grid">
        {(walks || []).map((w) => <WalkCard key={w._id} walk={w} />)}
      </div>
    </main>
  );
}
