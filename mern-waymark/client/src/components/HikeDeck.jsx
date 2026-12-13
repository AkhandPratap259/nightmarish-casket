import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { inr, fmtDate } from '../api.js';
import ElevationProfile from './ElevationProfile.jsx';

// B15 card-deck stack with swipe + D5 3D tilt: the featured hikes sit in a
// stack over the contour backdrop. The top card tilts in 3D with layered
// depth (title, elevation profile and score at different translateZ), and
// advances by swipe/drag, buttons, or arrow keys.
export default function HikeDeck({ hikes }) {
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const drag = useRef(null);
  const moved = useRef(0);
  const n = hikes.length;
  if (!n) return <div className="deck deck-empty"><p className="muted">Loading featured hikes…</p></div>;
  const current = hikes[index % n];
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function advance(dir) {
    setIndex((i) => (i + dir + n) % n);
    setDragX(0);
    setTilt({ rx: 0, ry: 0 });
  }
  function onPointerDown(e) {
    drag.current = { startX: e.clientX, id: e.pointerId };
    moved.current = 0;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers */ }
  }
  function onPointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (drag.current) {
      const dx = e.clientX - drag.current.startX;
      moved.current = Math.max(moved.current, Math.abs(dx));
      setDragX(Math.max(-160, Math.min(160, dx)));
    } else if (!reduced && rect.width) {
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      setTilt({ rx: Math.max(-7, Math.min(7, -py * 12)), ry: Math.max(-9, Math.min(9, px * 14)) });
    }
  }
  function onPointerUp() {
    if (drag.current) {
      if (dragX < -70) advance(1);
      else if (dragX > 70) advance(-1);
      else setDragX(0);
    }
    drag.current = null;
  }
  function onClickCapture(e) {
    if (moved.current > 8) { e.preventDefault(); e.stopPropagation(); moved.current = 0; }
  }
  function cardTransform(pos) {
    if (pos === 0) return `translateX(${dragX}px) rotate(${dragX / 22}deg) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;
    if (pos === 1) return 'translateY(16px) rotate(-2.4deg) scale(0.962)';
    return 'translateY(32px) rotate(2.6deg) scale(0.924)';
  }
  const stack = [2, 1, 0].map((pos) => ({ pos, hike: hikes[(index + pos) % n] }));

  return (
    <div className="deck-wrap">
      <div
        className="deck"
        role="group"
        aria-label="Featured hikes deck — use the previous and next buttons, arrow keys, or swipe"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); advance(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); advance(-1); }
        }}
      >
        {stack.map(({ pos, hike }) => (
          <article
            key={`${pos}-${hike.id}`}
            className={`deck-card ${pos === 0 ? 'deck-top' : ''}`}
            style={{ transform: cardTransform(pos), zIndex: 3 - pos, transition: drag.current && pos === 0 ? 'none' : undefined }}
            aria-hidden={pos !== 0}
            onPointerDown={pos === 0 ? onPointerDown : undefined}
            onPointerMove={pos === 0 ? onPointerMove : undefined}
            onPointerUp={pos === 0 ? onPointerUp : undefined}
            onPointerCancel={pos === 0 ? onPointerUp : undefined}
            onPointerLeave={pos === 0 ? () => setTilt({ rx: 0, ry: 0 }) : undefined}
            onClickCapture={pos === 0 ? onClickCapture : undefined}
          >
            <div className="deck-card-head deck-layer-1">
              <span className="chip chip-terrain">{hike.terrain}</span>
              <span className="deck-score" aria-label={`Trail fit score ${hike.score} out of 100`}>{hike.score}<small>/100 fit</small></span>
            </div>
            <h2 className="deck-title deck-layer-2">{hike.title}</h2>
            <p className="muted deck-meta">{hike.city} · {fmtDate(hike.startsAt)} · {hike.difficulty} · with {hike.host?.name}</p>
            <div className="deck-profile deck-layer-1">
              <ElevationProfile title={hike.title} distanceKm={hike.distanceKm} elevationGainM={hike.elevationGainM} />
            </div>
            <p className="deck-facts">
              <span>{hike.distanceKm} km</span><span>↑ {hike.elevationGainM} m</span>
              <span>{hike.spotsLeft} of {hike.spotsTotal} spots</span><strong>{inr(hike.priceInr)}</strong>
            </p>
            {pos === 0 && <Link to={`/hikes/${hike.id}`} className="btn btn-small deck-open">Open hike</Link>}
          </article>
        ))}
      </div>
      <div className="deck-controls">
        <button type="button" className="btn btn-ghost btn-small" onClick={() => advance(-1)} aria-label="Previous featured hike">← Prev</button>
        <p className="deck-counter" role="status" aria-live="polite">
          {(index % n) + 1} of {n} — {current.title}
        </p>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => advance(1)} aria-label="Next featured hike">Next →</button>
      </div>
      <p className="muted small deck-hint">Swipe the card, use the buttons, or focus the deck and press ← →.</p>
    </div>
  );
}
