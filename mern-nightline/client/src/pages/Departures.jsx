import React, { useEffect, useMemo, useState } from 'react';
import { BERTH_TYPES, COACH_TYPES, departuresApi } from '../api.js';
import { useAuth } from '../App.jsx';
import DepartureCard from '../components/DepartureCard.jsx';

export default function Departures() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [all, setAll] = useState([]);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ q: '', from: '', to: '', coach: '', maxPrice: '', minBerths: '', sort: 'score' });
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    title: '', trainName: '', fromCity: '', toCity: '', coachType: 'Sleeper',
    berthTypes: ['Lower', 'Middle', 'Upper'], departsAt: '', durationMinutes: 480,
    berthsTotal: 64, priceInr: 750, description: ''
  });

  const load = (f) => {
    setState('loading');
    departuresApi.list(f)
      .then((d) => { setRows(d.departures); setState('ready'); })
      .catch((e) => { setError(e.message); setState('error'); });
  };
  useEffect(() => { load(filters); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    departuresApi.list({}).then((d) => setAll(d.departures)).catch(() => {});
  }, [user, notice]);

  const cities = useMemo(() => [...new Set(all.flatMap((d) => [d.fromCity, d.toCity]))].sort(), [all]);
  const set = (k, v) => { const f = { ...filters, [k]: v }; setFilters(f); load(f); };

  async function create(e) {
    e.preventDefault();
    setNotice('');
    try {
      const d = await departuresApi.create({
        ...form,
        departsAt: new Date(form.departsAt).toISOString(),
        durationMinutes: Number(form.durationMinutes),
        berthsTotal: Number(form.berthsTotal),
        priceInr: Number(form.priceInr)
      });
      setNotice(`Departure published: ${d.departure.title} (${d.departure.fromCity} to ${d.departure.toCity}).`);
      setShowCreate(false);
      load(filters);
    } catch (err) { setNotice(err.message); }
  }
  const toggleBerth = (b) => setForm((f) => ({
    ...f,
    berthTypes: f.berthTypes.includes(b) ? f.berthTypes.filter((x) => x !== b) : [...f.berthTypes, b]
  }));

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker mono">THE DEPARTURE BOARD</p>
      <h1>Overnight departures</h1>
      <p className="lede">
        {user
          ? `Scored for ${user.name}: ${user.preferredBerth} berth, ${user.preferredWindow} window, ${user.comfortMinutes}-minute comfort.`
          : 'Guest scores use a labelled neutral midpoint on the personal factors — sign in for your own Berth Fit Score.'}
      </p>

      <form className="filter-bar" onSubmit={(e) => e.preventDefault()} aria-label="Filter departures">
        <label>Search
          <input type="search" value={filters.q} placeholder="Train, city, title…"
            onChange={(e) => set('q', e.target.value)} />
        </label>
        <label>From
          <select value={filters.from} onChange={(e) => set('from', e.target.value)}>
            <option value="">Anywhere</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>To
          <select value={filters.to} onChange={(e) => set('to', e.target.value)}>
            <option value="">Anywhere</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>Coach
          <select value={filters.coach} onChange={(e) => set('coach', e.target.value)}>
            <option value="">All coaches</option>
            {COACH_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>Max price (₹)
          <input type="number" min="0" value={filters.maxPrice} placeholder="Any"
            onChange={(e) => set('maxPrice', e.target.value)} />
        </label>
        <label>Min berths open
          <input type="number" min="0" value={filters.minBerths} placeholder="Any"
            onChange={(e) => set('minBerths', e.target.value)} />
        </label>
        <label>Sort
          <select value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="score">Berth Fit Score</option>
            <option value="price">Price, low first</option>
            <option value="departure">Departure time</option>
          </select>
        </label>
      </form>

      {user && (user.role === 'conductor' || user.role === 'admin') && (
        <div className="create-box">
          <button type="button" className="btn btn-ghost" aria-expanded={showCreate}
            onClick={() => setShowCreate((s) => !s)}>
            {showCreate ? 'Close the form' : 'Publish a departure'}
          </button>
          {showCreate && (
            <form className="stack-form" onSubmit={create}>
              <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label>Train name<input required value={form.trainName} onChange={(e) => setForm({ ...form, trainName: e.target.value })} /></label>
              <label>From city<input required value={form.fromCity} onChange={(e) => setForm({ ...form, fromCity: e.target.value })} /></label>
              <label>To city<input required value={form.toCity} onChange={(e) => setForm({ ...form, toCity: e.target.value })} /></label>
              <label>Coach type
                <select value={form.coachType} onChange={(e) => setForm({ ...form, coachType: e.target.value })}>
                  {COACH_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <fieldset>
                <legend>Berth types offered</legend>
                {BERTH_TYPES.map((b) => (
                  <label key={b} className="check-label">
                    <input type="checkbox" checked={form.berthTypes.includes(b)} onChange={() => toggleBerth(b)} /> {b}
                  </label>
                ))}
              </fieldset>
              <label>Departs at<input required type="datetime-local" value={form.departsAt} onChange={(e) => setForm({ ...form, departsAt: e.target.value })} /></label>
              <label>Duration (minutes)<input required type="number" min="60" max="2400" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></label>
              <label>Berths total<input required type="number" min="1" max="200" value={form.berthsTotal} onChange={(e) => setForm({ ...form, berthsTotal: e.target.value })} /></label>
              <label>Price (₹)<input required type="number" min="0" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} /></label>
              <label>Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
              <button type="submit" className="btn">Publish departure</button>
            </form>
          )}
        </div>
      )}
      {notice && <p className="notice" role="status">{notice}</p>}

      {state === 'loading' && <p className="muted mono" role="status">READING THE BOARD…</p>}
      {state === 'error' && <p className="error-box" role="alert">Could not load departures: {error}</p>}
      {state === 'ready' && rows.length === 0 && (
        <div className="empty-box">
          <h2>No trains match that board</h2>
          <p>Loosen a filter — the night is long and the chart changes.</p>
        </div>
      )}
      {state === 'ready' && rows.length > 0 && (
        <div className="card-grid">
          {rows.map((d) => <DepartureCard key={d._id} departure={d} />)}
        </div>
      )}
    </main>
  );
}
