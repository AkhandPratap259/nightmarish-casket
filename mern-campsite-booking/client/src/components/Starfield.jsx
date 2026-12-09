import { useEffect, useRef } from 'react';

// Canvas starfield with a cursor spotlight (D2): the pointer carries a soft
// lens of light that brightens the stars and constellation lines near it.
// Pointer effects are decorative only — the page works fully without them.
export default function Starfield({ density = 90, className = '' }) {
  const ref = useRef(null);
  const spot = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let stars = [];
    let w = 0;
    let h = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function seedStars() {
      stars = Array.from({ length: density }, () => ({
        x: Math.random(), y: Math.random(),
        r: 0.4 + Math.random() * 1.4,
        tw: Math.random() * Math.PI * 2,
        sp: 0.2 + Math.random() * 0.8,
        hue: Math.random() < 0.12 ? '255,214,102' : Math.random() < 0.2 ? '125,216,255' : '232,241,255'
      }));
    }
    function resize() {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.max(1, Math.floor(w * window.devicePixelRatio));
      canvas.height = Math.max(1, Math.floor(h * window.devicePixelRatio));
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      // Constellation lines between near neighbours, only inside the spotlight.
      const sx = spot.current.x;
      const sy = spot.current.y;
      for (const s of stars) {
        const px = s.x * w;
        const py = s.y * h;
        const d = Math.hypot(px - sx, py - sy);
        const near = Math.max(0, 1 - d / 220);
        const twinkle = reduced ? 0.75 : 0.45 + 0.35 * Math.sin(t / 1000 * s.sp + s.tw);
        const alpha = Math.min(1, twinkle + near * 0.6);
        ctx.beginPath();
        ctx.arc(px, py, s.r + near * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.hue},${alpha.toFixed(3)})`;
        ctx.fill();
      }
      if (sx > -100) {
        ctx.beginPath();
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 220);
        g.addColorStop(0, 'rgba(125,216,255,0.10)');
        g.addColorStop(1, 'rgba(125,216,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(sx - 220, sy - 220, 440, 440);
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    }
    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      spot.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    function onLeave() { spot.current = { x: -9999, y: -9999 }; }
    seedStars();
    resize();
    draw(0);
    if (!reduced) raf = requestAnimationFrame(draw);
    const parent = canvas.parentElement;
    parent.addEventListener('pointermove', onMove);
    parent.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', resize);
    };
  }, [density]);

  return <canvas ref={ref} className={`starfield ${className}`} aria-hidden="true" />;
}
