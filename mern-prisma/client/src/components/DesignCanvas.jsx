import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
// B16 infinite canvas (the MIXUP second layout): technique and palette tiles
// on a pannable, zoomable board. Drag to pan, buttons or keys to zoom/reset;
// every tile is also a real link, so keyboard users lose nothing.
const TILES = [
  { x: 40, y: 30, w: 230, title: 'Lampwork beads', body: 'Dots, stringers and encasing over a mandrel.', tone: 'teal' },
  { x: 330, y: 90, w: 210, title: 'Palette: teal · amber · ivory', body: 'The first-beads palette. Warm dots on a cool base.', tone: 'amber' },
  { x: 110, y: 250, w: 240, title: 'Fused panels', body: 'Cut, layer, tack-fuse. Kiln-fired overnight.', tone: 'cobalt' },
  { x: 430, y: 300, w: 220, title: 'The annealer', body: 'Slow cooling so the glass does not crack. Booked → shaped → annealing → ready.', tone: 'coral' },
  { x: 700, y: 60, w: 230, title: 'Borosilicate pendants', body: 'Imploded colour in a clear gather, loop pulled by hand.', tone: 'violet' },
  { x: 760, y: 280, w: 210, title: 'Marbles', body: 'A vortex built inside the mould, pontil polished away.', tone: 'mint' },
  { x: 40, y: 470, w: 230, title: 'Neon bending', body: 'Tube over a ribbon burner, bent into a word.', tone: 'coral' },
  { x: 360, y: 520, w: 240, title: 'Soft-glass vessels', body: 'First gather at the glory hole, instructor at your shoulder.', tone: 'teal' },
  { x: 700, y: 500, w: 230, title: 'Studio Fit Score', body: 'Technique, level, palette, instructor, stations — every point explained.', tone: 'amber' }
];
export default function DesignCanvas() {
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const drag = useRef(null);
  const clampK = (k) => Math.min(1.8, Math.max(0.45, k));
  function onPointerDown(e) {
    if (e.target.closest('a, button')) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
  }
  function onPointerMove(e) {
    const d = drag.current;
    if (!d) return;
    const nx = d.ox + (e.clientX - d.sx);
    const ny = d.oy + (e.clientY - d.sy);
    setView((v) => ({ ...v, x: nx, y: ny }));
  }
  function endDrag() { drag.current = null; }
  return (
    <div className="canvas-shell">
      <div className="canvas-tools" role="group" aria-label="Canvas controls">
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setView((v) => ({ ...v, k: clampK(v.k * 1.2) }))}>Zoom in</button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setView((v) => ({ ...v, k: clampK(v.k / 1.2) }))}>Zoom out</button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setView({ x: 0, y: 0, k: 1 })}>Reset view</button>
        <span className="canvas-hint">Drag the board to pan · {Math.round(view.k * 100)}%</span>
      </div>
      <div
        className="design-canvas"
        data-testid="design-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="canvas-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          {TILES.map((t) => (
            <article key={t.title} className={`canvas-tile tone-${t.tone}`} style={{ left: t.x, top: t.y, width: t.w }}>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
              <Link to="/sessions">See sessions</Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
