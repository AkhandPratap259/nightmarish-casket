import React, { useEffect, useRef } from 'react';

const PALETTE = ['#ff5da2', '#2f6bff', '#00b39a', '#ffb000', '#7c5cff', '#ff7a59'];

// Pointer-reactive particle field. Each orb is a hive member, sized by
// their credit balance and coloured by their first skill; the pointer
// gently pushes orbs away and they spring back (snappy spring).
export default function ParticleField({ members = [] }) {
  const canvasRef = useRef(null);
  const pointer = useRef({ x: -9999, y: -9999, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;
    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const dots = members.length > 0
      ? members.map((m, i) => ({
          x: Math.random(), y: Math.random(),
          r: 5 + Math.min(14, (m.credits || 3) * 1.4),
          colour: PALETTE[i % PALETTE.length],
          vx: (Math.random() - 0.5) * 0.0006,
          vy: (Math.random() - 0.5) * 0.0006,
          label: m.name
        }))
      : Array.from({ length: 18 }, (_, i) => ({
          x: Math.random(), y: Math.random(),
          r: 5 + Math.random() * 9,
          colour: PALETTE[i % PALETTE.length],
          vx: (Math.random() - 0.5) * 0.0006,
          vy: (Math.random() - 0.5) * 0.0006,
          label: ''
        }));

    function resize() {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
      const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
      pointer.current = { x, y, active: true };
    }
    function onLeave() { pointer.current.active = false; }
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    function tick() {
      ctx.clearRect(0, 0, w, h);
      // soft aurora wash behind the orbs
      const wash = ctx.createRadialGradient(w * 0.7, h * 0.3, 10, w * 0.7, h * 0.3, Math.max(w, h) * 0.6);
      wash.addColorStop(0, 'rgba(255, 93, 162, 0.14)');
      wash.addColorStop(0.6, 'rgba(47, 107, 255, 0.08)');
      wash.addColorStop(1, 'rgba(47, 107, 255, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);

      for (const d of dots) {
        if (!reduced) {
          d.x += d.vx; d.y += d.vy;
          if (d.x < 0.02 || d.x > 0.98) d.vx *= -1;
          if (d.y < 0.04 || d.y > 0.96) d.vy *= -1;
        }
        let px = d.x * w;
        let py = d.y * h;
        if (pointer.current.active) {
          const dx = px - pointer.current.x;
          const dy = py - pointer.current.y;
          const dist = Math.hypot(dx, dy);
          const repel = 90;
          if (dist < repel && dist > 0.1) {
            const push = ((repel - dist) / repel) * 26;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }
        // chrome rim + glow
        ctx.beginPath();
        ctx.arc(px, py, d.r + 5, 0, Math.PI * 2);
        ctx.fillStyle = d.colour + '2e';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, d.r, 0, Math.PI * 2);
        ctx.fillStyle = d.colour;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px - d.r * 0.3, py - d.r * 0.35, d.r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fill();
      }
      // faint links between near orbs
      ctx.lineWidth = 1;
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const a = dots[i]; const b = dots[j];
          const dx = (a.x - b.x) * w;
          const dy = (a.y - b.y) * h;
          const dist = Math.hypot(dx, dy);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.strokeStyle = `rgba(27, 20, 48, ${0.1 * (1 - dist / 110)})`;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [members]);

  return <canvas ref={canvasRef} className="particle-canvas" aria-hidden="true" />;
}
