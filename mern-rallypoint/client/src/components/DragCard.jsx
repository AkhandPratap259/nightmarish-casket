import { useEffect, useRef, useState } from 'react';
// D3 — drag-and-throw card with inertia. Pointer drag tracks velocity; on
// release the card keeps travelling with friction, and if it is flung over
// a position slot it lands there. Keyboard users get the same result from
// the "Send to" menu on each card.
export default function DragCard({ player, onDrop, positions }) {
  const ref = useRef(null);
  const [drag, setDrag] = useState(null); // { x, y, vx, vy }
  const [menuOpen, setMenuOpen] = useState(false);
  const stateRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, lastX: 0, lastY: 0, lastT: 0, pointerId: null });
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const el = ref.current;
    el.setPointerCapture(e.pointerId);
    const s = stateRef.current;
    s.pointerId = e.pointerId; s.x = 0; s.y = 0; s.vx = 0; s.vy = 0;
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now();
    setDrag({ x: 0, y: 0, vx: 0, vy: 0 });
  };
  const onPointerMove = (e) => {
    const s = stateRef.current;
    if (s.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - s.lastT);
    const nx = s.x + (e.clientX - s.lastX);
    const ny = s.y + (e.clientY - s.lastY);
    s.vx = ((e.clientX - s.lastX) / dt) * 16;
    s.vy = ((e.clientY - s.lastY) / dt) * 16;
    s.x = nx; s.y = ny; s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = now;
    setDrag({ x: nx, y: ny, vx: s.vx, vy: s.vy });
    // Highlight whichever position slot the card is over.
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    document.querySelectorAll('.pos-slot').forEach((slot) => {
      const sr = slot.getBoundingClientRect();
      slot.classList.toggle('over', cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom);
    });
  };
  const finishDrag = () => {
    const s = stateRef.current;
    if (s.pointerId === null) return;
    s.pointerId = null;
    document.querySelectorAll('.pos-slot.over').forEach((slot) => slot.classList.remove('over'));
    const el = ref.current;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let landed = null, landedTeam = null;
    document.querySelectorAll('.pos-slot[data-position]').forEach((slot) => {
      const sr = slot.getBoundingClientRect();
      if (cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom) { landed = slot.dataset.position; landedTeam = slot.dataset.team || null; }
    });
    if (landed) { setDrag(null); onDrop(player, landed, landedTeam); return; }
    // Inertia: keep travelling, friction 0.92 per frame, then spring home.
    if (reduced() || (Math.abs(s.vx) < 1 && Math.abs(s.vy) < 1)) { setDrag(null); return; }
    let { x, y, vx, vy } = s;
    const step = () => {
      vx *= 0.92; vy *= 0.92; x += vx; y += vy;
      if (Math.abs(vx) < 0.6 && Math.abs(vy) < 0.6) {
        // Spring back to the pool.
        const startX = x, startY = y, t0 = performance.now();
        const back = (t) => {
          const k = Math.min(1, (t - t0) / 220);
          const e2 = 1 - (1 - k) * (1 - k);
          setDrag({ x: startX * (1 - e2), y: startY * (1 - e2), vx: 0, vy: 0 });
          if (k < 1) requestAnimationFrame(back); else setDrag(null);
        };
        requestAnimationFrame(back);
        return;
      }
      setDrag({ x, y, vx, vy });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const style = drag ? { transform: `translate(${drag.x}px, ${drag.y}px) rotate(${Math.max(-8, Math.min(8, drag.vx * 0.35))}deg)`, transition: 'none' } : { transition: 'transform .45s cubic-bezier(.22,1,.36,1)' };
  return (
    <div
      ref={ref}
      className={`drag-card${drag ? ' dragging' : ''}`}
      style={style}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      role="group"
      aria-label={`${player.name}, skill ${player.skill}`}
    >
      <strong>{player.name}</strong>
      <div className="meta">{player.position || 'Any'} · {player.experience}</div>
      <div className="skills">
        <span className="tag">Skill {player.skill}</span>
        <span className="tag tag-blue">Stamina {player.stamina}</span>
      </div>
      <div className="mini-bar" aria-hidden="true"><i style={{ width: `${player.skill}%` }} /></div>
      <div className="mini-bar red" aria-hidden="true"><i style={{ width: `${player.stamina}%` }} /></div>
      <div style={{ marginTop: 10 }}>
        <button type="button" className="btn btn-sm btn-ghost" aria-expanded={menuOpen} onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}>
          {menuOpen ? 'Close positions' : 'Send to position…'}
        </button>
        {menuOpen && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
            {positions.map((pos, i) => (
              <button key={`${pos}-${i}`} type="button" className="chip" onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDrop(player, pos, null); }}>{pos}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
