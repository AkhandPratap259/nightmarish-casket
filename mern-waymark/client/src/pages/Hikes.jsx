import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { hikesApi, inr, fmtDate, fmtTime, TERRAINS, DIFFICULTIES } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import ElevationProfile from '../components/ElevationProfile.jsx';
import TiltCard from '../components/TiltCard.jsx';
import { useAuth } from '../App.jsx';

export default function Hikes() {
  const { user } = useAuth();
  const [hikes, setHikes] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState({ terrain: '', city: '', difficulty: '', maxPrice: '', minSpots: '', sort: 'score' });
  const [form, setForm] = useState({ title: '', terrain: TERRAINS[0], description: '', city: '', difficulty: 'All levels', distanceKm: 8, elevationGainM: 300, spotsTotal: 10, priceInr: 999, startsAt: '', durationMins: 240 });
  const cardRefs = useRef(new Map());
  const prevRects = useRef(new Map());

  const load = useCallback(() => {
    hikesApi.list(filters)
      .then((d) => { setHikes(d.hikes); setError(''); })
      .catch((e) => setError(e.message));
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  // D7 FLIP reorder: when filtering or sorting reshuffles the grid, cards
  // that survive glide from their old position to the new one.
  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nextRects = new Map();
    cardRefs.current.forEach((el, id) => { if (el) nextRects.set(id, el.getBoundingClientRect()); });
    if (!reduced) {
      nextRects.forEach((rect, id) => {
        const prev = prevRects.current.get(id);
        const el = cardRefs.current.get(id);
        if (!prev || !el || !el.animate) return;
        const dx = prev.left - rect.left;
        const dy = prev.top - rect.top;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          el.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
            { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
          );
        }
      });
    }
    prevRects.current = nextRects;
  }, [hikes]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const setFormField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function createHike(e) {
    e.preventDefault();
    setError(''); setNotice('');
    try {
      const d = await hikesApi.create({
        ...form,
        distanceKm: Number(form.distanceKm),
        elevationGainM: Number(form.elevationGainM),
        spotsTotal: Number(form.spotsTotal),
        priceInr: Number(form.priceInr),
        durationMins: Number(form.durationMins),
        startsAt: new Date(form.startsAt).toISOString()
      });
      setNotice(`Hike published: ${d.hike.title}`);
      setForm((f) => ({ ...f, title: '', description: '', startsAt: '' }));
      load();
    } catch (err) { setError(err.message); }
  }

  const cities = [...new Set(hikes.map((h) => h.city))];

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">Trail board</p>
      <h1>Hikes</h1>
      <p className="muted section-lede">Sorted by Trail Fit Score unless you choose otherwise. Sign in and the score is computed against your terrains, skill level and comfort distance.</p>

      <form className="filter-bar" onSubmit={(e) => e.preventDefault()} aria-label="Filter hikes">
        <label>Terrain
          <select value={filters.terrain} onChange={set('terrain')}>
            <option value="">All terrains</option>
            {TERRAINS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>City
          <select value={filters.city} onChange={set('city')}>
            <option value="">All cities</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>Difficulty
          <select value={filters.difficulty} onChange={set('difficulty')}>
            <option value="">All difficulties</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label>Max price (₹)
          <input type="number" min="0" inputMode="numeric" value={filters.maxPrice} onChange={set('maxPrice')} placeholder="Any" />
        </label>
        <label>Min spots
          <input type="number" min="0" inputMode="numeric" value={filters.minSpots} onChange={set('minSpots')} placeholder="Any" />
        </label>
        <label>Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Best fit</option>
            <option value="price">Lowest price</option>
            <option value="soonest">Soonest first</option>
          </select>
        </label>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setFilters({ terrain: '', city: '', difficulty: '', maxPrice: '', minSpots: '', sort: 'score' })}>Clear filters</button>
      </form>

      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted" role="status">{hikes.length} hike{hikes.length === 1 ? '' : 's'} on the board</p>

      <div className="card-grid">
        {hikes.map((h) => (
          <article
            key={h.id}
            className="hike-card"
            ref={(el) => { if (el) cardRefs.current.set(h.id, el); else cardRefs.current.delete(h.id); }}
          >
            <TiltCard>
              <div className="card-top tilt-layer-1">
                <span className="chip chip-terrain">{h.terrain}</span>
                <ScoreGauge score={h.score} size="sm" />
              </div>
              <h2 className="card-title tilt-layer-2"><Link to={`/hikes/${h.id}`}>{h.title}</Link></h2>
              <p className="muted">{h.city} · {fmtDate(h.startsAt)} {fmtTime(h.startsAt)} · {h.difficulty}</p>
              <div className="card-profile tilt-layer-1">
                <ElevationProfile title={h.title} distanceKm={h.distanceKm} elevationGainM={h.elevationGainM} />
              </div>
              <p className="muted">With {h.host?.name}{h.host?.ratingCount ? ` · ★ ${h.host.ratingAvg.toFixed(1)} (${h.host.ratingCount})` : ''}</p>
              <p className="card-foot"><strong>{inr(h.priceInr)}</strong><span>{h.distanceKm} km · ↑ {h.elevationGainM} m · {h.spotsLeft} of {h.spotsTotal} spots</span></p>
            </TiltCard>
          </article>
        ))}
      </div>
      {hikes.length === 0 && !error && (
        <div className="empty">
          <h2>No hikes match</h2>
          <p>Loosen a filter — the trail is still out there.</p>
        </div>
      )}

      {user && (user.role === 'host' || user.role === 'admin') && (
        <section className="form-card" aria-labelledby="open-hike">
          <h2 id="open-hike">Lead a new hike</h2>
          <form onSubmit={createHike} className="form-grid">
            <label>Title<input required value={form.title} onChange={setFormField('title')} placeholder="Dawn ridge above the reservoir" /></label>
            <label>Terrain
              <select value={form.terrain} onChange={setFormField('terrain')}>
                {TERRAINS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label>City<input required value={form.city} onChange={setFormField('city')} placeholder="Lucknow" /></label>
            <label>Difficulty
              <select value={form.difficulty} onChange={setFormField('difficulty')}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label>Distance (km)<input type="number" min="0.5" max="80" step="0.5" required value={form.distanceKm} onChange={setFormField('distanceKm')} /></label>
            <label>Elevation gain (m)<input type="number" min="0" max="4000" required value={form.elevationGainM} onChange={setFormField('elevationGainM')} /></label>
            <label>Spots<input type="number" min="1" max="40" required value={form.spotsTotal} onChange={setFormField('spotsTotal')} /></label>
            <label>Price (₹)<input type="number" min="0" required value={form.priceInr} onChange={setFormField('priceInr')} /></label>
            <label>Duration (minutes)<input type="number" min="30" max="720" required value={form.durationMins} onChange={setFormField('durationMins')} /></label>
            <label>Starts at<input type="datetime-local" required value={form.startsAt} onChange={setFormField('startsAt')} /></label>
            <label className="span-2">Description<textarea rows="3" value={form.description} onChange={setFormField('description')} placeholder="Route, terrain, water, and what hikers should carry" /></label>
            <button type="submit" className="btn">Publish hike</button>
          </form>
        </section>
      )}
    </main>
  );
}
