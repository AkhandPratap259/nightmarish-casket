import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtDate, fmtTime, kartClassLabel, inr, heatsApi } from '../api.js';
import HeatCard from '../components/HeatCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 44 Design DNA (N=44, not MIXUP): A18 Broadcast sport primary
// (diagonals, score-bug graphics, chequer flashes) x A8 Clay 3D secondary
// (chunky rounded clay surfaces, soft stacked shadows). B16 Infinite
// canvas primary layout (pan-and-zoom track map) with B7 Radial/orbit
// accent (grip dial). C6 Bricolage Grotesque + IBM Plex Sans.
// D1 Magnetic buttons/cursor primary, D3 Drag-and-throw cards secondary.
// E5 Shared-element morph transition, F4 Mechanical stepped motion.

// D1: magnetic CTA — the button leans toward the pointer and snaps back
// in mechanical steps on leave. Disabled under reduced motion / touch.
function MagneticLink({ to, className, children }) {
  const ref = useRef(null);
  function move(e) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.25;
    const y = (e.clientY - r.top - r.height / 2) * 0.35;
    ref.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  function leave() { if (ref.current) ref.current.style.transform = ''; }
  return (
    <Link ref={ref} to={to} className={`magnetic ${className || ''}`} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </Link>
  );
}

// B16: infinite canvas track map. Drag to pan, buttons (or +/- keys when
// focused) to zoom. Node positions are a schematic circuit layout; the
// labelled grip/score/karts values are the real seeded data.
const NODE_POS = [
  [18, 30], [42, 14], [68, 22], [86, 44], [74, 72], [48, 84], [24, 74], [10, 52]
];
function TrackCanvas({ heats, selected, onSelect }) {
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const drag = useRef(null);
  function down(e) {
    if (e.target.closest('button')) return;
    drag.current = { sx: e.clientX, sy: e.clientY, x: view.x, y: view.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag.current) return;
    setView((v) => ({ ...v, x: drag.current.x + (e.clientX - drag.current.sx), y: drag.current.y + (e.clientY - drag.current.sy) }));
  }
  function up() { drag.current = null; }
  const zoom = (d) => setView((v) => ({ ...v, scale: Math.min(1.8, Math.max(0.6, +(v.scale + d).toFixed(2))) }));
  return (
    <div className="canvas-shell">
      <div
        className="track-canvas" role="application" aria-label="Pan and zoom track map of upcoming heats. Drag to pan; use the zoom buttons to zoom."
        tabIndex={0}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => {
          if (e.key === '+' || e.key === '=') zoom(0.2);
          if (e.key === '-') zoom(-0.2);
          if (e.key.startsWith('Arrow')) {
            e.preventDefault();
            const d = 24;
            setView((v) => ({ ...v, x: v.x + (e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0), y: v.y + (e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0) }));
          }
        }}
      >
        <div className="canvas-plane" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
          <svg className="circuit-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M18 30 L42 14 L68 22 L86 44 L74 72 L48 84 L24 74 L10 52 Z" fill="none" />
          </svg>
          {heats.map((h, i) => {
            const [x, y] = NODE_POS[i % NODE_POS.length];
            return (
              <button
                key={h._id} type="button"
                className={`canvas-node ${selected?._id === h._id ? 'active' : ''}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                onClick={() => onSelect(h)}
                aria-pressed={selected?._id === h._id}
                aria-label={`${h.title}, grip index ${h.gripIndex}, fit ${h.score} of 100`}
              >
                <span className="node-score">{h.score}</span>
                <span className="node-name">{h.location.split('—')[0].trim()}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="canvas-tools">
        <button type="button" className="btn btn-ghost btn-small" onClick={() => zoom(0.2)} aria-label="Zoom in">Zoom +</button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => zoom(-0.2)} aria-label="Zoom out">Zoom −</button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setView({ x: 0, y: 0, scale: 1 })}>Reset view</button>
        <span className="mono muted" aria-live="polite">{Math.round(view.scale * 100)}%</span>
      </div>
      <p className="muted mono">Schematic circuit layout — drag to pan. Node labels show each heat&apos;s real (demo) fit score.</p>
    </div>
  );
}

// B7: radial grip dial — heats orbit a centre readout; selecting an orb
// (click or keyboard) swaps the centre in stepped broadcast fashion.
function GripDial({ heats, selected, onSelect }) {
  return (
    <div className="dial" role="group" aria-label="Radial grip dial">
      <div className="dial-centre" aria-live="polite">
        {selected ? (
          <>
            <span className="dial-grip">{selected.gripIndex}</span>
            <span className="mono">grip index</span>
            <span className="dial-title">{selected.title}</span>
          </>
        ) : <span className="mono">pick a heat</span>}
      </div>
      {heats.map((h, i) => {
        const angle = (i / Math.max(1, heats.length)) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + Math.cos(angle) * 42;
        const y = 50 + Math.sin(angle) * 42;
        return (
          <button
            key={h._id} type="button"
            className={`dial-orb ${selected?._id === h._id ? 'active' : ''}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            onClick={() => onSelect(h)}
            aria-pressed={selected?._id === h._id}
            aria-label={`${h.title}, grip index ${h.gripIndex}`}
          >
            {h.gripIndex}
          </button>
        );
      })}
    </div>
  );
}

// D3: drag-and-throw cards. Fling a card sideways (or use its button) to
// throw it onto the grid slot; a weak drag springs back in steps.
function ThrowCard({ heat, thrown, onThrow }) {
  const ref = useRef(null);
  const drag = useRef(null);
  function down(e) {
    if (e.target.closest('a,button')) return;
    drag.current = { sx: e.clientX, lx: e.clientX, lt: performance.now(), v: 0 };
    ref.current.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag.current) return;
    const now = performance.now();
    const dt = Math.max(1, now - drag.current.lt);
    drag.current.v = (e.clientX - drag.current.lx) / dt;
    drag.current.lx = e.clientX; drag.current.lt = now;
    const dx = e.clientX - drag.current.sx;
    ref.current.style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)`;
  }
  function up(e) {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.sx;
    const v = drag.current.v;
    drag.current = null;
    ref.current.style.transform = '';
    if (Math.abs(dx) > 70 || Math.abs(v) > 0.55) onThrow(heat);
  }
  return (
    <article
      ref={ref} className={`throw-card glass ${thrown ? 'thrown' : ''}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    >
      <p className="eyebrow mono">{kartClassLabel(heat.kartClass)} · fit {heat.score}/100</p>
      <h3>{heat.title}</h3>
      <p className="muted">{heat.location} · {heat.kartsLeft} karts left</p>
      <p className="swipe-hint mono">{thrown ? 'ON THE GRID ✓' : 'drag & throw →'}</p>
      <button type="button" className="btn btn-small" onClick={() => onThrow(heat)}>
        {thrown ? 'On the grid' : 'Throw onto grid'}
      </button>
    </article>
  );
}

export default function Landing() {
  const [heats, setHeats] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [thrownId, setThrownId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    heatsApi.list({ sort: 'score' })
      .then((d) => { setHeats(d.heats); setSelected(d.heats[0] || null); })
      .catch((e) => setError(e.message));
  }, []);

  const top = heats && heats[0];
  const kartsOpen = heats ? heats.reduce((s, h) => s + h.kartsLeft, 0) : 0;

  function openSelected() {
    if (!selected) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && document.startViewTransition) {
      document.startViewTransition(() => navigate(`/heats/${selected._id}`));
    } else navigate(`/heats/${selected._id}`);
  }

  return (
    <main id="main" tabIndex={-1}>
      <section className="hero wrap">
        <div className="score-bug" role="status" aria-label={heats ? `${heats.length} heats listed, ${kartsOpen} karts open` : 'Loading heats'}>
          <span className="bug-live">DEMO</span>
          <span className="bug-cell">{heats ? heats.length : '–'} HEATS</span>
          <span className="bug-cell bug-score" key={kartsOpen}>{kartsOpen} KARTS OPEN</span>
        </div>
        <p className="eyebrow mono">Karting grand prix heats · demo data</p>
        <h1>Lights out. Your kart is waiting.</h1>
        <p className="lede">
          PitLane scores every heat 0–100 against your preferred kart class, the track-grip
          window, and how long you like to race. Every point is explained — no mystery numbers
          on the timing screen.
        </p>
        <div className="hero-cta">
          <MagneticLink to="/heats" className="btn">Browse heats</MagneticLink>
          <MagneticLink to="/register" className="btn btn-ghost">Join the grid</MagneticLink>
        </div>
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        {!heats && !error && <p className="muted mono">READING THE TIMING SCREEN…</p>}
      </section>

      {heats && heats.length === 0 && (
        <section className="wrap page">
          <div className="empty-state glass">
            <h2>No heats on the grid right now</h2>
            <p className="muted">The calendar is empty. Marshals can publish the first heat from the heats page.</p>
          </div>
        </section>
      )}

      {heats && heats.length > 0 && (
        <>
          <section className="wrap canvas-section" aria-label="Track map of upcoming heats">
            <h2>The track map</h2>
            <p className="muted">Pan and zoom the circuit. Pick a node to inspect that heat on the grip dial.</p>
            <TrackCanvas heats={heats} selected={selected} onSelect={setSelected} />
          </section>

          <section className="wrap dial-section" aria-label="Grip dial and selected heat">
            <div>
              <h2>The grip dial</h2>
              <p className="muted">
                Every orb is a heat, labelled with its grip index. The 70–90 band is the
                sweet spot in the Pit Fit Score.
              </p>
              <GripDial heats={heats} selected={selected} onSelect={setSelected} />
            </div>
            {selected && (
              <article className="glass panel selected-panel">
                <p className="eyebrow mono">{fmtDate(selected.startsAt)} · {fmtTime(selected.startsAt)} · {kartClassLabel(selected.kartClass)}</p>
                <h3 className="top-title" style={{ viewTransitionName: `heat-title-${selected._id}` }}>{selected.title}</h3>
                <p className="muted">{selected.location} · grip index {selected.gripIndex} · {inr(selected.priceInr)} · {selected.kartsLeft} of {selected.kartsTotal} karts left</p>
                <ScoreGauge score={selected.score} factors={selected.factors} showFactors />
                <button type="button" className="btn" onClick={openSelected}>Open this heat</button>
              </article>
            )}
          </section>

          <section className="wrap" aria-label="Throw a heat onto the grid">
            <h2>Throw one onto the grid</h2>
            <p className="muted">Drag a card and fling it — or use its button. Throwing picks your heat; booking still happens on its page, atomically.</p>
            <div className="throw-grid">
              {heats.slice(0, 4).map((h) => (
                <ThrowCard
                  key={h._id} heat={h} thrown={thrownId === h._id}
                  onThrow={(heat) => { setThrownId(heat._id); setSelected(heat); }}
                />
              ))}
            </div>
            {thrownId && (
              <p className="notice" role="status">
                Thrown onto the grid: {heats.find((h) => h._id === thrownId)?.title}.{' '}
                <Link to={`/heats/${thrownId}`}>Open it to book a kart</Link>
              </p>
            )}
          </section>

          {top && (
            <section className="wrap top-fit" aria-label="Top fitting heat">
              <h2>Top of the timing screen</h2>
              <div className="card-grid">
                {heats.slice(0, 3).map((h) => <HeatCard key={h._id} heat={h} />)}
              </div>
            </section>
          )}

          <section className="wrap steps" aria-label="How PitLane works">
            <h2>How race day runs</h2>
            <ol>
              <li><strong>Pick a kart class.</strong> Tell PitLane your preferred class and comfortable heat length; scores personalise instantly.</li>
              <li><strong>Read the grip.</strong> A grip index of 70–90 is the sweet spot — the track-grip factor says plainly whether a heat sits in it.</li>
              <li><strong>Book atomically.</strong> The last kart can only be claimed once, even if two drivers click together.</li>
              <li><strong>Race, then review.</strong> Get briefed, roll to the grid, finish, and review — marshal ratings recompute from real reviews.</li>
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
