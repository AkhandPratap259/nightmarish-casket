import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { styleLabel, fmtDate, fmtTime, inr, sessionsApi, GENRES } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 50 Design DNA: A20 Pastel dopamine (pill UI, playful pastel gradients)
// x A10 Dark luxury (black surfaces, gold hairlines, high-contrast serif).
// B14 Sidebar workspace with resizable panes (primary) / B5 Asymmetric
// 12-column editorial (accent). C1 Fraunces + Inter. D5 3D tilt cards with
// depth layers / D7 FLIP reorder on sort. E5 Shared-element morph.
// F4 Mechanical stepped motion. Signature moment: pastel bouquet cards tilt
// in 3D with layered petals over a black-and-gold atelier workspace whose
// sidebar pane resizes by drag or keyboard, and sorting FLIP-animates them.

function TiltCard({ session }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const id = session._id || session.id;
  function onMove(e) {
    const el = ref.current; if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(px * 14).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-py * 12).toFixed(2)}deg`);
    el.dataset.tilted = 'true';
  }
  function onLeave() {
    const el = ref.current; if (!el) return;
    el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg');
  }
  function open(e) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && document.startViewTransition) {
      e.preventDefault();
      document.startViewTransition(() => navigate(`/sessions/${id}`));
    }
  }
  return (
    <article className="tilt-card" ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} data-style={session.style}>
      <span className="petal petal-a" aria-hidden="true" />
      <span className="petal petal-b" aria-hidden="true" />
      <span className="petal petal-c" aria-hidden="true" />
      <div className="tilt-layer">
        <p className="eyebrow">{styleLabel(session.style)} · {session.difficulty} · freshness {session.freshnessIndex}</p>
        <h3><Link to={`/sessions/${id}`} onClick={open} style={{ viewTransitionName: `session-title-${id}` }}>{session.title}</Link></h3>
        <p className="muted">{session.location}</p>
        <p className="muted">{fmtDate(session.startsAt)} · {fmtTime(session.startsAt)} · {session.seatsLeft} of {session.seatsTotal} seats open</p>
        <div className="card-foot">
          <span className="price">{inr(session.priceInr)}</span>
          <ScoreGauge score={session.score} size="sm" transitionName={`session-gauge-${id}`} />
        </div>
      </div>
    </article>
  );
}

export default function Landing() {
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [style, setStyle] = useState('');
  const [sort, setSort] = useState('score');
  const [pane, setPane] = useState(300);
  const gridRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    sessionsApi.list({ sort: 'score' })
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e.message));
  }, []);

  const visible = sessions
    .filter((s) => !style || s.style === style)
    .slice()
    .sort((a, b) => (sort === 'price' ? a.priceInr - b.priceInr : sort === 'seats' ? b.seatsLeft - a.seatsLeft : b.score - a.score));

  // D7 FLIP: record positions, change order, invert, play — stepped (F4).
  function flipSort(next) {
    const grid = gridRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!grid || reduced) { setSort(next); return; }
    const before = new Map([...grid.children].map((el) => [el.dataset.key, el.getBoundingClientRect()]));
    setSort(next);
    requestAnimationFrame(() => {
      let moved = 0;
      [...grid.children].forEach((el) => {
        const prev = before.get(el.dataset.key);
        if (!prev) return;
        const now = el.getBoundingClientRect();
        const dx = prev.left - now.left; const dy = prev.top - now.top;
        if (dx || dy) {
          moved += 1;
          el.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
            { duration: 420, easing: 'steps(7, end)' }
          );
        }
      });
      grid.dataset.flipMoved = String(moved);
    });
  }

  function startDrag(e) {
    dragRef.current = { x: e.clientX, pane };
    const move = (ev) => {
      if (!dragRef.current) return;
      setPane(Math.max(220, Math.min(440, dragRef.current.pane + ev.clientX - dragRef.current.x)));
    };
    const up = () => { dragRef.current = null; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  const top = sessions[0];

  return (
    <main id="main" className="wrap page landing" tabIndex={-1}>
      <div className="workspace" style={{ '--pane': `${pane}px` }}>
        <aside className="side-pane" aria-label="Atelier workspace">
          <p className="eyebrow gold">PetalNoir atelier · Day 50</p>
          <h1 className="hero-title">Pastel petals.<br /><em>Black marble.</em><br />Honest scores.</h1>
          <p className="lede">
            Book a seat at a floral atelier workshop — romantic, wild, minimal
            or ikebana — scored by a transparent Bloom Fit Score that shows
            every factor, never a black box.
          </p>
          <div className="hero-ctas">
            <Link to="/sessions" className="btn">Browse workshops</Link>
            <Link to="/register" className="btn btn-ghost">Join PetalNoir</Link>
          </div>
          <div className="pane-block">
            <h2>Filter by style</h2>
            <div className="pill-row" role="group" aria-label="Style filter">
              <button type="button" className={`pill ${style === '' ? 'pill-on' : ''}`} aria-pressed={style === ''} onClick={() => setStyle('')}>All</button>
              {GENRES.map((g) => (
                <button key={g} type="button" className={`pill ${style === g ? 'pill-on' : ''}`} aria-pressed={style === g} onClick={() => setStyle(style === g ? '' : g)}>{styleLabel(g)}</button>
              ))}
            </div>
          </div>
          {top && (
            <div className="pane-block top-fit">
              <h2>Top Bloom Fit</h2>
              <p className="top-title">{top.title}</p>
              <p className="muted">{top.location} · {inr(top.priceInr)}</p>
              <ScoreGauge score={top.score} factors={top.factors} showFactors size="md" />
            </div>
          )}
          <label className="pane-slider">
            Sidebar width
            <input type="range" min="220" max="440" step="10" value={pane} onChange={(e) => setPane(Number(e.target.value))} aria-label="Sidebar width in pixels" />
            <span className="muted">{pane}px</span>
          </label>
        </aside>

        <div
          className="pane-handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          tabIndex={0}
          onPointerDown={startDrag}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') setPane((p) => Math.min(440, p + 20));
            if (e.key === 'ArrowLeft') setPane((p) => Math.max(220, p - 20));
          }}
        />

        <section className="main-pane" aria-label="Featured workshops">
          <div className="pane-head">
            <h2>Featured workshops</h2>
            <div className="pill-row" role="group" aria-label="Sort workshops">
              {[['score', 'Best fit'], ['price', 'Price'], ['seats', 'Seats open']].map(([key, label]) => (
                <button key={key} type="button" className={`pill ${sort === key ? 'pill-on' : ''}`} aria-pressed={sort === key} onClick={() => flipSort(key)}>{label}</button>
              ))}
            </div>
          </div>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          {!sessions.length && !error && <p className="muted">CUTTING FRESH STEMS…</p>}
          {sessions.length > 0 && visible.length === 0 && (
            <section className="panel empty-state"><h2>No workshops in this style yet</h2><p className="muted">Clear the style filter to see the whole bench.</p></section>
          )}
          <div className="tilt-grid" ref={gridRef}>
            {visible.map((s) => (
              <div key={s._id} data-key={s._id} className="tilt-cell"><TiltCard session={s} /></div>
            ))}
          </div>
        </section>
      </div>

      <section className="editorial" aria-label="How PetalNoir scores">
        <div className="ed-a">
          <p className="eyebrow gold">The Bloom Fit Score</p>
          <h2>Five factors. No black box.</h2>
          <p>Style affinity (30), stem freshness (25), session comfort (20), florist rating (15) and seats open (10) — shown factor by factor on every workshop, summing exactly to the score. Guests get a labelled neutral midpoint on the personal factors instead of a pretend personal score.</p>
        </div>
        <div className="ed-b">
          <h2>One seat, one winner</h2>
          <p>Booking claims a seat atomically on the server. If two members reach for the last seat at once, exactly one succeeds and the other gets an honest “this workshop is full” — race-tested, not hoped for.</p>
        </div>
        <div className="ed-c">
          <h2>Reserved to completed</h2>
          <p>Reserved → checked in → arranging → completed, advanced by button or swipe, with the petal wire announcing new workshops and bookings live over Socket.io.</p>
          <Link to="/sessions" className="btn">See all workshops</Link>
        </div>
      </section>
    </main>
  );
}
