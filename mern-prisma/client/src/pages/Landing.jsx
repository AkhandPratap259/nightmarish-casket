import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { sessionsApi, inr, fmtDate } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import ParticleField from '../components/ParticleField.jsx';
import DesignCanvas from '../components/DesignCanvas.jsx';

const STEPS = [
  { title: 'Book a station', body: 'One atomic claim takes the station. If two makers race for the last torch, exactly one wins — the other is told plainly, never double-booked.' },
  { title: 'Shape it hot', body: 'Gather, marver, blow, dot and encase with an instructor at your shoulder. Mark your piece shaped when it leaves the flame.' },
  { title: 'Anneal it slow', body: 'Glass cools in the annealer on a controlled ramp so it does not crack. The pipeline shows every piece, live, as it moves.' },
  { title: 'Collect it ready', body: 'When the instructor signs it ready, your piece is waiting at the studio — and your review recomputes their rating in the open.' }
];

export default function Landing() {
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const pathRef = useRef(null);
  const stepsRef = useRef(null);

  useEffect(() => {
    sessionsApi.list()
      .then((d) => { setSessions(d.sessions); setSelected(d.sessions[0] || null); })
      .catch((e) => setError(e.message));
  }, []);

  // D13 scroll-scrubbed SVG path: the molten gather line draws itself as
  // the reader scrolls through the four steps.
  useEffect(() => {
    const path = pathRef.current; const section = stepsRef.current;
    if (!path || !section) return undefined;
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    let raf = 0;
    function update() {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      path.style.strokeDashoffset = `${len * (1 - progress)}`;
    }
    function onScroll() { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const openStations = sessions.reduce((s, x) => s + x.stationsLeft, 0);
  const avgScore = sessions.length ? Math.round(sessions.reduce((s, x) => s + x.score, 0) / sessions.length) : 0;
  const cheapest = sessions.length ? Math.min(...sessions.map((x) => x.priceInr)) : 0;
  const top = sessions[0];
  const orbit = sessions.slice(0, 8);

  return (
    <main id="main" tabIndex={-1}>
      <section className="hero">
        <ParticleField />
        <div className="hero-aurora" aria-hidden="true" />
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Glassblowing &amp; lampwork studio</p>
            <h1>Hot glass, <span className="chrome-text">honest scores</span>, one station at a time.</h1>
            <p className="lede">
              Prisma books torch and kiln stations for bead, pendant, panel and vessel sessions.
              Every session carries a transparent Studio Fit Score — technique, level, palette,
              instructor and stations — with the maths shown factor by factor.
            </p>
            <div className="hero-actions">
              <Link to="/sessions" className="btn">Browse sessions</Link>
              <Link to="/register" className="btn btn-ghost">Join the studio</Link>
            </div>
            <dl className="stat-strip">
              <div><dt>Open sessions</dt><dd>{sessions.length}</dd></div>
              <div><dt>Stations open</dt><dd>{openStations}</dd></div>
              <div><dt>Average fit</dt><dd>{avgScore}/100</dd></div>
              <div><dt>From</dt><dd>{inr(cheapest)}</dd></div>
            </dl>
            {error && <p className="error" role="alert">{error}</p>}
          </div>

          <div className="orbit-wrap">
            <div className="orbit" role="group" aria-label="Sessions orbiting the furnace — choose one">
              <div className="orbit-ring ring-a" aria-hidden="true" />
              <div className="orbit-ring ring-b" aria-hidden="true" />
              <div className="furnace-core" aria-hidden="true"><span>Furnace<br />1,100°C</span></div>
              {orbit.map((s, i) => {
                const angle = (i / Math.max(1, orbit.length)) * Math.PI * 2 - Math.PI / 2;
                const radius = i % 2 === 0 ? 42 : 31;
                const left = 50 + Math.cos(angle) * radius;
                const topPct = 50 + Math.sin(angle) * radius;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`orbit-orb ${selected && selected.id === s.id ? 'active' : ''}`}
                    style={{ left: `${left}%`, top: `${topPct}%` }}
                    aria-label={`${s.title}, fit score ${s.score}`}
                    aria-pressed={Boolean(selected && selected.id === s.id)}
                    onClick={() => setSelected(s)}
                  >
                    <span className="orb-score">{s.score}</span>
                    <span className="orb-technique">{s.technique}</span>
                  </button>
                );
              })}
            </div>
            {selected && (
              <div className="orbit-detail glass-card" aria-live="polite">
                <p className="eyebrow">{selected.technique} · {selected.city} · {fmtDate(selected.startsAt)}</p>
                <h2>{selected.title}</h2>
                <p className="muted">{selected.stationsLeft} of {selected.stationsTotal} stations left · {inr(selected.priceInr)} · {selected.level}</p>
                <Link to={`/sessions/${selected.id}`} className="btn btn-small">Open session</Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {top && (
        <section className="wrap section">
          <div className="top-match glass-card">
            <div>
              <p className="eyebrow">Top fit right now</p>
              <h2>{top.title}</h2>
              <p>{top.description}</p>
              <p className="muted">With {top.host?.name} · {top.city} · {fmtDate(top.startsAt)} · {inr(top.priceInr)}</p>
              <Link to={`/sessions/${top.id}`} className="btn btn-small">See the full breakdown</Link>
            </div>
            <ScoreGauge score={top.score} factors={top.factors} showFactors size="lg" />
          </div>
        </section>
      )}

      <section className="wrap section">
        <p className="eyebrow">The design board</p>
        <h2>Pan the studio board</h2>
        <p className="muted section-lede">Techniques, palettes and the annealer, laid out on an infinite canvas. Drag to pan, zoom with the controls — every tile links to real sessions.</p>
        <DesignCanvas />
      </section>

      <section className="wrap section steps-section" ref={stepsRef}>
        <p className="eyebrow">From flame to shelf</p>
        <h2>How a piece travels</h2>
        <div className="steps-grid">
          <svg className="gather-path" viewBox="0 0 120 640" aria-hidden="true" preserveAspectRatio="none">
            <path ref={pathRef} d="M60 10 C 110 120, 10 210, 60 320 C 110 430, 10 520, 60 630" />
          </svg>
          <ol className="steps-list">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step-card glass-card">
                <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Sessions on the board</h2>
          <Link to="/sessions">All sessions →</Link>
        </div>
        <div className="card-grid">
          {sessions.slice(0, 4).map((s) => (
            <article key={s.id} className="session-card glass-card">
              <div className="card-top">
                <span className="chip">{s.technique}</span>
                <ScoreGauge score={s.score} size="sm" />
              </div>
              <h3><Link to={`/sessions/${s.id}`}>{s.title}</Link></h3>
              <p className="muted">{s.city} · {fmtDate(s.startsAt)} · {s.level}</p>
              <p className="palette-row">{(s.palette || []).map((c) => <span key={c} className={`swatch sw-${c}`} title={c} aria-label={c} />)}</p>
              <p className="card-foot"><strong>{inr(s.priceInr)}</strong><span>{s.stationsLeft} stations left</span></p>
            </article>
          ))}
        </div>
        {sessions.length === 0 && !error && <p className="muted">Loading sessions from the furnace…</p>}
      </section>
    </main>
  );
}
