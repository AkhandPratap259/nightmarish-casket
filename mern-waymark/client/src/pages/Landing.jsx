import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { hikesApi, inr, fmtDate } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import HikeDeck from '../components/HikeDeck.jsx';
import ElevationProfile from '../components/ElevationProfile.jsx';

const STEPS = [
  { title: 'Book a spot', body: 'One atomic claim takes the spot. If two hikers race for the last place on a ridge, exactly one wins — the other is told plainly, never double-booked.' },
  { title: 'Get briefed', body: 'Your guide briefs the group: route, weather, water, and what to carry. The booking moves to Briefed only when the guide says so.' },
  { title: 'Walk the trail', body: 'You confirm you are on the trail, and the pipeline shows every booking live as the group moves along the contour lines.' },
  { title: 'Complete & review', body: 'The guide signs the hike completed at the trailhead. Your review then recomputes their rating in the open, for the next hiker.' }
];

function Contours() {
  return (
    <svg className="hero-contours" viewBox="0 0 600 600" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {[70, 120, 175, 235, 300, 370, 445].map((r, i) => (
        <path
          key={r}
          d={`M ${300 - r} 300 C ${300 - r} ${300 - r * 0.72}, ${300 - r * 0.4} ${300 - r}, 300 ${300 - r} C ${300 + r * 0.55} ${300 - r * 0.94}, ${300 + r} ${300 - r * 0.45}, ${300 + r} 300 C ${300 + r} ${300 + r * 0.66}, ${300 + r * 0.45} ${300 + r}, 300 ${300 + r} C ${300 - r * 0.5} ${300 + r * 0.92}, ${300 - r} ${300 + r * 0.5}, ${300 - r} 300 Z`}
          className={i % 2 ? 'contour-line contour-soft' : 'contour-line'}
        />
      ))}
      <circle cx="300" cy="300" r="5" className="contour-summit" />
    </svg>
  );
}

export default function Landing() {
  const [hikes, setHikes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    hikesApi.list().then((d) => setHikes(d.hikes)).catch((e) => setError(e.message));
  }, []);

  const openSpots = hikes.reduce((s, x) => s + x.spotsLeft, 0);
  const avgScore = hikes.length ? Math.round(hikes.reduce((s, x) => s + x.score, 0) / hikes.length) : 0;
  const cheapest = hikes.length ? Math.min(...hikes.map((x) => x.priceInr)) : 0;
  const top = hikes[0];

  return (
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <Contours />
        <span className="hero-blob blob-a" aria-hidden="true" />
        <span className="hero-blob blob-b" aria-hidden="true" />
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Guided trails &amp; hikes</p>
            <h1>Walk the line of the land.</h1>
            <p className="lede">
              Waymark books spots on guide-led ridge, forest, waterfall and alpine hikes.
              Every hike carries a transparent Trail Fit Score — terrain, fitness, distance,
              guide and spots — with the maths shown factor by factor.
            </p>
            <div className="hero-actions">
              <Link to="/hikes" className="btn">Browse hikes</Link>
              <Link to="/register" className="btn btn-ghost">Join the trail</Link>
            </div>
            <dl className="stat-strip">
              <div><dt>Open hikes</dt><dd>{hikes.length}</dd></div>
              <div><dt>Spots open</dt><dd>{openSpots}</dd></div>
              <div><dt>Average fit</dt><dd>{avgScore}/100</dd></div>
              <div><dt>From</dt><dd>{inr(cheapest)}</dd></div>
            </dl>
            {error && <p className="error" role="alert">{error}</p>}
          </div>
          <HikeDeck hikes={hikes.slice(0, 5)} />
        </div>
      </section>

      {top && (
        <section className="wrap section">
          <div className="top-match">
            <div>
              <p className="eyebrow">Top fit right now</p>
              <h2>{top.title}</h2>
              <p>{top.description}</p>
              <p className="muted">With {top.host?.name} · {top.city} · {fmtDate(top.startsAt)} · {top.distanceKm} km · ↑ {top.elevationGainM} m · {inr(top.priceInr)}</p>
              <ElevationProfile title={top.title} distanceKm={top.distanceKm} elevationGainM={top.elevationGainM} large />
              <Link to={`/hikes/${top.id}`} className="btn btn-small">See the full breakdown</Link>
            </div>
            <ScoreGauge score={top.score} factors={top.factors} showFactors size="lg" />
          </div>
        </section>
      )}

      <section className="wrap section">
        <div className="section-head">
          <div>
            <p className="eyebrow">Field notes</p>
            <h2>Trail journal</h2>
          </div>
          <Link to="/hikes">All hikes →</Link>
        </div>
        <div className="journal">
          {hikes.map((h, i) => (
            <article key={h.id} className="journal-card">
              <p className="journal-terrain">{h.terrain}</p>
              <h3><Link to={`/hikes/${h.id}`}>{h.title}</Link></h3>
              <p className="muted">{h.city} · {fmtDate(h.startsAt)} · {h.difficulty}</p>
              <p>{h.description}</p>
              {i % 2 === 0 && <ElevationProfile title={h.title} distanceKm={h.distanceKm} elevationGainM={h.elevationGainM} />}
              <p className="card-foot"><strong>{inr(h.priceInr)}</strong><span>{h.distanceKm} km · ↑ {h.elevationGainM} m · {h.spotsLeft} spots</span></p>
            </article>
          ))}
        </div>
        {hikes.length === 0 && !error && <p className="muted">Reading the trail register…</p>}
      </section>

      <section className="wrap section">
        <p className="eyebrow">Trailhead to summit</p>
        <h2>How a hike travels</h2>
        <ol className="steps-list">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step-row">
              <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Next on the board</h2>
          <Link to="/hikes">All hikes →</Link>
        </div>
        <ul className="preview-list">
          {hikes.slice(0, 4).map((h) => (
            <li key={h.id}>
              <Link to={`/hikes/${h.id}`} className="preview-row">
                <span className="preview-title">{h.title}</span>
                <span className="muted">{h.terrain} · {h.city} · {fmtDate(h.startsAt)}</span>
                <span className="preview-score">{h.score}/100</span>
                <strong>{inr(h.priceInr)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
