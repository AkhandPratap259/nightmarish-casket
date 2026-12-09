import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SkyGauge from '../components/SkyGauge.jsx';
import { sitesApi, inr } from '../api.js';

const STATES = ['Ladakh', 'Himachal Pradesh', 'Gujarat', 'Karnataka', 'Rajasthan', 'Tamil Nadu'];

export default function Sites() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [state, setState] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxBortle, setMaxBortle] = useState('');
  const [sort, setSort] = useState('score');

  useEffect(() => {
    setLoading(true);
    sitesApi.list({ q, state, maxPrice, maxBortle, sort })
      .then((d) => { setSites(d.sites); setLoading(false); })
      .catch(() => { setError('The campsites could not be loaded.'); setLoading(false); });
  }, [q, state, maxPrice, maxBortle, sort]);

  return (
    <div className="page wrap">
      <h1>Campsites</h1>
      <p className="lede">Every site carries its Sky &amp; Stay score with the factors behind it. Filter by darkness, price or state — the order never hides the maths.</p>
      <form className="filters" onSubmit={(e) => e.preventDefault()} aria-label="Filter campsites">
        <label>
          Search
          <input type="search" id="f-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Hanle, Spiti, desert…" />
        </label>
        <label>
          State
          <select id="f-state" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">All states</option>
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Max price / night
          <input type="number" id="f-price" min="0" step="50" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="No limit" />
        </label>
        <label>
          Darkest sky (Bortle ≤)
          <select id="f-bortle" value={maxBortle} onChange={(e) => setMaxBortle(e.target.value)}>
            <option value="">Any darkness</option>
            <option value="1">1 — pristine</option>
            <option value="2">2 — truly dark</option>
            <option value="3">3 — rural</option>
            <option value="4">4 — rural/suburban</option>
          </select>
        </label>
        <label>
          Sort by
          <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="score">Sky score</option>
            <option value="darkest">Darkest first</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
          </select>
        </label>
      </form>

      {loading && <p className="loading" role="status">Scanning the night sky…</p>}
      {error && <p className="error-box" role="alert">{error}</p>}
      {!loading && !error && sites.length === 0 && (
        <div className="empty-state">
          <h2>No campsites under those stars</h2>
          <p>Nothing matches those filters. Loosen the price or the darkness and try again.</p>
          <button type="button" className="btn" onClick={() => { setQ(''); setState(''); setMaxPrice(''); setMaxBortle(''); }}>Clear the filters</button>
        </div>
      )}
      <div className="site-grid">
        {sites.map((site) => (
          <article key={site._id} className="site-card">
            <div className="site-card-head">
              <h2><Link to={`/sites/${site._id}`}>{site.name}</Link></h2>
              <span className="bortle-chip">Bortle {site.bortle}</span>
            </div>
            <p className="muted">{site.location}, {site.state} · {site.elevationM.toLocaleString('en-IN')} m · {site.distanceFromCityKm} km from city glow</p>
            <p>{site.description}</p>
            <SkyGauge sky={site.sky} compact />
            <div className="site-card-foot">
              <span className="site-price">{inr(site.pricePerNight)} <small>/ night</small></span>
              <span className="muted">{site.pitches} pitches · ★ {site.ratingAvg || '—'} ({site.ratingCount})</span>
            </div>
            <Link className="btn" to={`/sites/${site._id}`}>See the sky &amp; book</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
