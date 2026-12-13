import React, { useEffect, useRef } from 'react';
// D11 pointer-reactive particle field: glass-dust motes drift in the aurora
// and scatter away from the pointer, like sparks off a hot gather.
// Disabled under prefers-reduced-motion.
export default function ParticleField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = canvas.getContext('2d');
    let raf; let w = 0; let h = 0;
    const pointer = { x: -9999, y: -9999 };
    const colours = ['126,240,201', '55,182,255', '255,179,92', '255,122,148'];
    let dots = [];
    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = canvas.width = Math.max(1, Math.floor(rect.width));
      h = canvas.height = Math.max(1, Math.floor(rect.height));
      const count = Math.min(110, Math.floor((w * h) / 14000));
      dots = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: 1 + Math.random() * 2.4, c: colours[i % colours.length]
      }));
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.x - pointer.x; const dy = d.y - pointer.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 12000 && dist2 > 0.01) {
          const dist = Math.sqrt(dist2);
          const push = (110 - dist) / 110;
          d.vx += (dx / dist) * push * 0.14;
          d.vy += (dy / dist) * push * 0.14;
        }
        d.vx *= 0.96; d.vy *= 0.96;
        d.x += d.vx + Math.sin((d.y + performance.now() / 900)) * 0.12;
        d.y += d.vy - 0.08;
        if (d.x < -6) d.x = w + 6; if (d.x > w + 6) d.x = -6;
        if (d.y < -6) d.y = h + 6; if (d.y > h + 6) d.y = -6;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${d.c},0.75)`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    }
    function onLeave() { pointer.x = -9999; pointer.y = -9999; }
    resize();
    tick();
    window.addEventListener('resize', resize);
    canvas.parentElement.addEventListener('pointermove', onMove);
    canvas.parentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.parentElement?.removeEventListener('pointermove', onMove);
      canvas.parentElement?.removeEventListener('pointerleave', onLeave);
    };
  }, []);
  return <canvas ref={ref} className="particle-field" aria-hidden="true" />;
}
