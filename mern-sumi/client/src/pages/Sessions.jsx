import React, { useCallback, useEffect, useState } from 'react';
import { LEVELS, SCRIPTS, sessionsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import SessionCard from '../components/SessionCard.jsx';

export default function Sessions() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ script: '', city: '', level: '', maxPrice: '', minSeats: '', sort: 'score' });
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    title: '', script: 'Kaisho', city: '', venue: '', level: 'All levels',
    durationMinutes: 90, seatsTotal: 10, priceInr: 899, startsAt: '', description: ''
  });

  const load = useCallback(() => {
    sessionsApi.list(filters).then((d) => setSessions(d.sessions)).catch((e) => setError(e.message));
  }, [filters]);
  useEffect(load, [load]);
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const setFormField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await sessionsApi.create({
        ...form,
        durationMinutes: Number(form.durationMinutes),
        seatsTotal: Number(form.seatsTotal),
        priceInr: Number(form.priceInr),
        startsAt: new Date(form.startsAt).toISOString()
      });
      setCreateOpen(false);
      setNotice(`Session opened: ${d.session.title}`);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">Studio calendar</p>
      <h1>Sessions</h1>
      <p className="lede">Every card carries its Stroke Fit Score{user ? ' for you' : ' — sign in to personalise it'}. The ink stroke on each tile is drawn from that session&rsquo;s length and open seats.</p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <form className="filter-bar" aria-label="Filter sessions" onSubmit={(e) => e.preventDefault()}>
        <label>Script
          <select value={filters.script} onChange={set('script')}>
            <option value="">All scripts</option>
            {SCRIPTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>City<input value={filters.city} onChange={set('city')} placeholder="Pune" /></label>
        <label>Level
          <select value={filters.level} onChange={set('level')}>
            <option value="">All levels</option>
            {LEVELS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Max price (₹)<input type="number" min="0" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="1000" /></label>
        <label>Min seats<input type="number" min="0" value={filters.minSeats} onChange={set('minSeats')} placeholder="5" /></label>
        <label>Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Stroke fit</option>
            <option value="price">Price, low first</option>
            <option value="date">Soonest</option>
            <option value="duration">Shortest</option>
          </select>
        </label>
        <button type="button" className="btn btn-ghost btn-small"
          onClick={() => setFilters({ script: '', city: '', level: '', maxPrice: '', minSeats: '', sort: 'score' })}>
          Clear filters
        </button>
        {user && user.role !== 'member' && (
          <button type="button" className="btn btn-small" onClick={() => setCreateOpen(true)}>Open a session</button>
        )}
      </form>
      {!sessions && !error && <p className="muted">Loading sessions…</p>}
      {sessions && sessions.length === 0 && (
        <div className="empty"><h2>Blank washi</h2><p>No sessions match those filters. Loosen one and the ink will flow again.</p></div>
      )}
      <div className="card-grid">
        {sessions && sessions.map((s) => <SessionCard key={s._id} session={s} />)}
      </div>

      <Modal open={createOpen} title="Open a session" onClose={() => setCreateOpen(false)}>
        <form onSubmit={create} className="form-grid">
          <label>Title<input required value={form.title} onChange={setFormField('title')} /></label>
          <label>Script
            <select value={form.script} onChange={setFormField('script')}>
              {SCRIPTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>City<input required value={form.city} onChange={setFormField('city')} /></label>
          <label>Venue<input value={form.venue} onChange={setFormField('venue')} /></label>
          <label>Level
            <select value={form.level} onChange={setFormField('level')}>
              {LEVELS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label>Duration (minutes)<input type="number" min="15" max="480" required value={form.durationMinutes} onChange={setFormField('durationMinutes')} /></label>
          <label>Seats<input type="number" min="1" max="60" required value={form.seatsTotal} onChange={setFormField('seatsTotal')} /></label>
          <label>Price (₹)<input type="number" min="0" required value={form.priceInr} onChange={setFormField('priceInr')} /></label>
          <label>Starts at<input type="datetime-local" required value={form.startsAt} onChange={setFormField('startsAt')} /></label>
          <label className="span-2">Description<textarea value={form.description} onChange={setFormField('description')} rows={3} /></label>
          <button type="submit" className="btn">Open session</button>
        </form>
      </Modal>
    </main>
  );
}
