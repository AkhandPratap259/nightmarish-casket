import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { genreLabel, fmtDate, fmtTime, inr, sessionsApi } from '../api.js';
import SessionCard from '../components/SessionCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 49 Design DNA: A6 Synthwave 80s x A16 Observatory space,
// B12 Magazine spread with overlapping blocks (primary) + B16 Infinite
// canvas with pan and zoom (accent), C7 Anton + Barlow,
// D11 Pointer-reactive particle field, D13 Scroll-scrubbed SVG path,
// E10 Page flip, F3 Playful bounce. Not a MIXUP day (49 not divisible by 3).
const STEPS = [
  { title: 'Pick your genre', body: 'Racing, rhythm, puzzle or versus. Your preferred genre is worth 30 of the 100 Cabinet Fit points — the maths is printed on every card, magazine-style.' },
  { title: 'Check the cabinet', body: 'Every listing carries a cabinet-condition index for the machine in front of you. It scales to 25 points, so a worn cabinet scores honestly lower than a near-pristine one.' },
  { title: 'Claim the station', body: 'Hold to confirm and the station is claimed atomically — two players racing for the last station produce exactly one winner and one honest 409.' }
];

function ParticleField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    let raf = 0; let w = 0; let h = 0;
    const pointer = { x: -999, y: -999 };
    const dots = Array.from({ length: 90 }, (_, i) => ({
      x: (i * 137.5) % 100, y: (i * 89.3) % 100, r: 1 + (i % 3), hue: i % 3
    }));
    function resize() {
      const rect = canvas.getBoundingClientRect();
      w = canvas.width = Math.max(300, Math.floor(rect.width));
      h = canvas.height = Math.max(200, Math.floor(rect.height));
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        let x = (d.x / 100) * w; let y = (d.y / 100) * h;
        const dx = x - pointer.x; const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120 && dist > 0.01) { const push = (120 - dist) / 6; x += (dx / dist) * push; y += (dy / dist) * push; }
        ctx.beginPath();
        ctx.fillStyle = ['#ff2e88', '#22d3ee', '#facc15'][d.hue];
        ctx.globalAlpha = 0.85;
        ctx.arc(x, y, d.r + (dist < 120 ? 1.4 : 0), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduced) raf = requestAnimationFrame(draw);
    }
    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left; pointer.y = e.clientY - rect.top;
      canvas.dataset.pointer = `${Math.round(pointer.x)},${Math.round(pointer.y)}`;
      if (reduced) draw();
    }
    resize(); draw();
    window.addEventListener('resize', resize);
    canvas.parentElement.addEventListener('pointermove', onMove);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); canvas.parentElement?.removeEventListener('pointermove', onMove); };
  }, []);
  return <canvas ref={ref} className="particle-field" data-testid="particle-field" aria-hidden="true" />;
}

function ScrubPath() {
  const ref = useRef(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    function onScroll() {
      const el = ref.current; if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const p = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
      setProgress(p);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const len = 900;
  return (
    <section className="scrub-section panel" ref={ref} aria-label="How a night runs">
      <h2 className="section-title">One coin, three moves</h2>
      <svg viewBox="0 0 900 160" className="scrub-svg" role="img" aria-label="A neon route line that draws itself as you scroll">
        <path d="M20 130 C 180 20, 320 150, 470 70 S 760 20, 880 90" className="scrub-track" />
        <path d="M20 130 C 180 20, 320 150, 470 70 S 760 20, 880 90" className="scrub-line" data-testid="scrub-line"
          strokeDasharray={len} strokeDashoffset={Math.round(len * (1 - progress))} />
        <circle cx="20" cy="130" r="8" className="scrub-dot" />
        <circle cx="470" cy="70" r="8" className="scrub-dot" />
        <circle cx="880" cy="90" r="8" className="scrub-dot" />
      </svg>
      <div className="score-tiles">
        {STEPS.map((s, i) => (
          <article key={s.title} className={`score-tile tile-${['pink', 'cyan', 'yellow'][i]}`}>
            <strong>{String(i + 1).padStart(2, '0')}</strong><h3>{s.title}</h3><p>{s.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function InfiniteCanvas({ sessions }) {
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const drag = useRef(null);
  function onPointerDown(e) { drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; }
  function onPointerMove(e) {
    if (!drag.current) return;
    setView((v) => ({ ...v, x: drag.current.vx + (e.clientX - drag.current.x), y: drag.current.vy + (e.clientY - drag.current.y) }));
  }
  function end() { drag.current = null; }
  return (
    <section className="canvas-section panel" aria-label="Arcade nights on an infinite canvas">
      <div className="canvas-head">
        <h2 className="section-title">The grid, unrolled</h2>
        <div className="canvas-tools">
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setView((v) => ({ ...v, zoom: Math.min(1.6, +(v.zoom + 0.2).toFixed(2)) }))}>Zoom in</button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setView((v) => ({ ...v, zoom: Math.max(0.6, +(v.zoom - 0.2).toFixed(2)) }))}>Zoom out</button>
          <span className="mono muted" data-testid="canvas-zoom">{Math.round(view.zoom * 100)}%</span>
        </div>
      </div>
      <p className="muted">Drag to pan the observatory chart of this week&apos;s nights. Every tile is a real listing with its real Cabinet Fit Score.</p>
      <div className="infinite-canvas" data-testid="infinite-canvas" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={end} onPointerLeave={end}>
        <div className="canvas-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}>
          {sessions.map((s, i) => (
            <Link key={s._id} to={`/sessions/${s._id}`} className={`canvas-tile tile-pos-${i % 8}`}>
              <span className="eyebrow mono">{genreLabel(s.genre)} · {s.score}/100</span>
              <strong>{s.title}</strong>
              <span>{s.location} · {s.stationsLeft} stations open</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Landing() {
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    sessionsApi.list({ sort: 'score' })
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e.message));
  }, []);
  const featured = sessions.slice(0, 4);
  const top = sessions[0];
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="hero magazine-hero">
        <ParticleField />
        <div className="sun" aria-hidden="true" />
        <div className="grid-floor" aria-hidden="true" />
        <p className="eyebrow mono issue-line">NeonGrid magazine · Issue 49 · Retro arcade &amp; synth nights</p>
        <h1 className="hero-title">INSERT COIN.<br /><span>CLAIM THE</span><br />STATION.</h1>
        <p className="hero-lede">
          Book a station at a retro arcade and synth night — racing heats, rhythm
          cabinets, puzzle ladders, versus brackets — each scored with a transparent
          Cabinet Fit Score that shows its working.
        </p>
        <div className="hero-actions">
          <Link to="/sessions" className="btn">Browse arcade nights</Link>
          <Link to="/register" className="btn btn-ghost">Join NeonGrid</Link>
        </div>
        {top && (
          <article className="cover-block panel">
            <p className="eyebrow mono">Cover story · top fit {top.score}/100</p>
            <h2><Link to={`/sessions/${top._id}`}>{top.title}</Link></h2>
            <p className="muted">{top.location} · {fmtDate(top.startsAt)} {fmtTime(top.startsAt)} · {inr(top.priceInr)}</p>
            <ScoreGauge score={top.score} factors={top.factors} showFactors size="md" />
          </article>
        )}
        {error && <p className="notice notice-error" role="alert">{error}</p>}
      </section>

      <section aria-label="Featured arcade nights" className="magazine-spread">
        <h2 className="section-title">This week on the grid</h2>
        {!sessions.length && !error && <p className="muted mono">WARMING UP THE CRT…</p>}
        <div className="spread-grid">
          {featured.map((s, i) => (
            <div key={s._id} className={`spread-cell spread-${i}`}><SessionCard session={s} /></div>
          ))}
        </div>
      </section>

      <ScrubPath />
      {sessions.length > 0 && <InfiniteCanvas sessions={sessions} />}

      <section aria-label="How the Cabinet Fit Score works" className="panel">
        <h2 className="section-title">The Cabinet Fit Score, in full</h2>
        <div className="score-tiles">
          <article className="score-tile tile-pink"><strong>30</strong><h3>Genre affinity</h3><p>Your preferred genre earns the full 30; another genre earns 10; guests get a labelled neutral 15.</p></article>
          <article className="score-tile tile-cyan"><strong>25</strong><h3>Cabinet condition</h3><p>The cabinet-condition index of the machine, scaled linearly. Worn cabinets score lower, honestly.</p></article>
          <article className="score-tile tile-yellow"><strong>20</strong><h3>Session comfort</h3><p>Inside your comfortable session length earns the full 20; longer nights taper by ratio.</p></article>
          <article className="score-tile tile-violet"><strong>15</strong><h3>Host rating</h3><p>The host&apos;s review average scaled to 15; a new host starts at a neutral 9.</p></article>
          <article className="score-tile tile-pink"><strong>10</strong><h3>Stations open</h3><p>The share of stations still open when you look.</p></article>
        </div>
        <p className="muted">Cabinet-condition index values are seeded demo data describing the arcade&apos;s own cabinets, not measurements of any real machine.</p>
      </section>
    </main>
  );
}
