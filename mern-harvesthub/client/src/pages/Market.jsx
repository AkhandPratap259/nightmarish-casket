import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { boxesApi, farmsApi, inr } from '../api.js';
import FreshnessGauge from '../components/FreshnessGauge.jsx';

export default function Market() {
  const [boxes, setBoxes] = useState([]);
  const [farms, setFarms] = useState([]);
  const [farm, setFarm] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inSeason, setInSeason] = useState(false);
  const [sort, setSort] = useState('freshest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => { farmsApi.list().then(setFarms).catch(() => setFarms([])); }, []);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    boxesApi.list({ farm, maxPrice, inSeason: inSeason ? 'true' : undefined, sort })
      .then((b) => { if (alive) { setBoxes(b); setLoading(false); } })
      .catch((err) => { if (alive) { setError(err.message); setLoading(false); } });
    return () => { alive = false; };
  }, [farm, maxPrice, inSeason, sort]);
  return (
    <div className="page">
      <div className="wrap">
        <span className="eyebrow">The market · Week of the harvest</span>
        <h1>This week&rsquo;s boxes</h1>
        <p className="page-sub">Every box is scored 0–100 on harvest recency, farm distance, in-season share and price against the local market. The score is on the card; the maths is one click away.</p>
        <div className="filters" role="search">
          <div className="field">
            <label htmlFor="f-farm">Farm</label>
            <select id="f-farm" value={farm} onChange={(e) => setFarm(e.target.value)}>
              <option value="">All farms</option>
              {farms.map((f) => <option key={f._id} value={f._id}>{f.name} · {f.distanceKm} km</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-price">Max price (₹)</label>
            <input id="f-price" type="number" min="0" step="50" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Any" />
          </div>
          <div className="field">
            <label htmlFor="f-sort">Sort by</label>
            <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="freshest">Freshest first</option>
              <option value="cheapest">Cheapest first</option>
              <option value="stock">Fewest left first</option>
            </select>
          </div>
          <label className="check-field">
            <input type="checkbox" checked={inSeason} onChange={(e) => setInSeason(e.target.checked)} /> Fully in season only
          </label>
        </div>
        {error && <p className="error-box" role="alert">{error}</p>}
        {loading ? <p className="loading-state">Loading the market…</p> : boxes.length === 0 ? (
          <div className="empty-state">
            <h2>No boxes match those filters</h2>
            <p>Try a higher max price, another farm, or clear the in-season filter.</p>
            <button type="button" className="btn" onClick={() => { setFarm(''); setMaxPrice(''); setInSeason(false); setSort('freshest'); }}>Clear filters</button>
          </div>
        ) : (
          <div className="masonry">
            {boxes.map((b) => (
              <article className="box-card" key={b._id}>
                {b.stock <= 2 && b.stock > 0 && <span className="stamp stamp-low">Only {b.stock} left</span>}
                {b.stock === 0 && <span className="stamp stamp-out">Sold out</span>}
                <h2><Link to={`/boxes/${b._id}`}>{b.name}</Link></h2>
                <p className="box-farm">{b.farm?.name} · {b.farm?.area} · {b.farm?.distanceKm} km away</p>
                <FreshnessGauge freshness={b.freshness} compact />
                <ul className="box-items">
                  {b.items.slice(0, 4).map((it) => <li key={it.name}>{it.name}{it.qty ? ` — ${it.qty}` : ''}{it.inSeason ? '' : ' (out of season)'}</li>)}
                  {b.items.length > 4 && <li>…and {b.items.length - 4} more</li>}
                </ul>
                <p className="box-price"><strong>{inr(b.price)}</strong> <s>{inr(b.marketPrice)}</s> <span className="save">save {inr(b.marketPrice - b.price)}</span></p>
                <p className="box-stock">Serves {b.serves} · {b.stock > 0 ? `${b.stock} left this week` : 'Sold out this week'}</p>
                <Link className="btn btn-block" to={`/boxes/${b._id}`}>See the box</Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
