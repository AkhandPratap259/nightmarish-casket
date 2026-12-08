import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { boxesApi, farmsApi, inr } from '../api.js';
import FreshnessGauge from '../components/FreshnessGauge.jsx';
import ParallaxShapes from '../components/ParallaxShapes.jsx';

export default function Landing() {
  const [boxes, setBoxes] = useState([]);
  const [farms, setFarms] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all([boxesApi.list({ sort: 'freshest' }), farmsApi.list()])
      .then(([b, f]) => { if (alive) { setBoxes(b); setFarms(f); } })
      .catch((err) => { if (alive) setError(err.message); });
    return () => { alive = false; };
  }, []);
  const top = boxes[0];
  const boxesLeft = boxes.reduce((s, b) => s + (b.stock || 0), 0);
  const avgFresh = boxes.length ? Math.round(boxes.reduce((s, b) => s + (b.freshness?.score || 0), 0) / boxes.length) : 0;
  const cheapest = boxes.length ? Math.min(...boxes.map((b) => b.price)) : 0;
  return (
    <div className="page landing">
      <ParallaxShapes />
      <section className="hero wrap">
        <div className="hero-copy">
          <span className="eyebrow">Farm-to-door · This week only</span>
          <h1>FRESH OFF<br />THE <span className="hl-red">FARM</span>,<br />NO <span className="hl-blue">MIDDLEMAN</span>.</h1>
          <p className="hero-sub">Weekly produce boxes straight from farms around Unnao, Lucknow and Kanpur. Every box carries a freshness score with the maths shown — harvest day, farm distance, what is in season, and what the mandi would charge.</p>
          <div className="hero-cta">
            <Link className="btn btn-red btn-big" to="/market">Browse this week&rsquo;s boxes</Link>
            <Link className="btn btn-big" to="/orders">Track an order</Link>
          </div>
          <ul className="stat-strip" aria-label="This week at a glance">
            <li><strong>{farms.length}</strong><span>partner farms</span></li>
            <li><strong>{boxes.length}</strong><span>boxes this week</span></li>
            <li><strong>{boxesLeft}</strong><span>boxes still left</span></li>
            <li><strong>{avgFresh}/100</strong><span>average freshness</span></li>
            <li><strong>{cheapest ? inr(cheapest) : '—'}</strong><span>cheapest box</span></li>
          </ul>
          {error && <p className="error-box" role="alert">{error}</p>}
        </div>
        <div className="hero-card">
          {top ? (
            <article className="box-card hero-box">
              <span className="stamp">Pick of the week</span>
              <h2>{top.name}</h2>
              <p className="box-farm">{top.farm?.name} · {top.farm?.area} · {top.farm?.distanceKm} km away</p>
              <FreshnessGauge freshness={top.freshness} />
              <p className="box-price"><strong>{inr(top.price)}</strong> <s>{inr(top.marketPrice)}</s> <span className="save">save {inr(top.marketPrice - top.price)}</span></p>
              <p className="box-stock">{top.stock > 0 ? `${top.stock} left this week` : 'Sold out this week'}</p>
              <Link className="btn btn-blue btn-block" to={`/boxes/${top._id}`}>See the box</Link>
            </article>
          ) : (
            <div className="box-card hero-box"><p>Loading this week&rsquo;s boxes…</p></div>
          )}
          <div className="hero-ticket" aria-hidden="true"><span>100% FARM DIRECT</span><span>NO COLD STORAGE LIES</span></div>
        </div>
      </section>
      <section className="marquee" aria-hidden="true">
        <div className="marquee-track">
          <span>Picked this week ✳ Farm direct ✳ No middleman ✳ Priced against the mandi ✳&nbsp;</span>
          <span>Picked this week ✳ Farm direct ✳ No middleman ✳ Priced against the mandi ✳&nbsp;</span>
        </div>
      </section>
      <section className="wrap preview">
        <div className="section-head">
          <h2>This week&rsquo;s harvest</h2>
          <Link className="btn btn-sm" to="/market">See all {boxes.length} boxes</Link>
        </div>
        {boxes.length === 0 ? (
          <p className="empty-state">No boxes listed for this week yet — the farmers are still picking.</p>
        ) : (
          <div className="masonry">
            {boxes.slice(0, 6).map((b) => (
              <article className="box-card" key={b._id}>
                <h3><Link to={`/boxes/${b._id}`}>{b.name}</Link></h3>
                <p className="box-farm">{b.farm?.name} · {b.farm?.distanceKm} km</p>
                <FreshnessGauge freshness={b.freshness} compact />
                <p className="box-price"><strong>{inr(b.price)}</strong> <s>{inr(b.marketPrice)}</s></p>
                <p className="box-stock">{b.stock > 0 ? `${b.stock} left` : 'Sold out'}</p>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="wrap how">
        <h2>How a box gets to you</h2>
        <ol className="how-steps">
          <li><span className="how-num">1</span><h3>Farmers list the week</h3><p>Each farm lists what it actually picked, with the harvest date on the box — not a warehouse date.</p></li>
          <li><span className="how-num">2</span><h3>You claim a box</h3><p>Stock is limited and claimed atomically: hold to confirm, and the box is yours. Two people grabbing the last one cannot both win.</p></li>
          <li><span className="how-num">3</span><h3>It travels the lanes</h3><p>Ordered → packed → out for delivery → delivered. Watch your box move down the pipeline, live.</p></li>
        </ol>
      </section>
    </div>
  );
}
