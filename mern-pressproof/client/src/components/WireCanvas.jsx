import { useEffect, useRef } from 'react';

// Generative halftone wire-map: one column per topic, dot size driven by the
// live story count for that topic. Dots near the pointer swell; on touch
// devices the field slowly pulses instead. Static when reduced motion is on.
export default function WireCanvas({ topicCounts = [], height = 260 }) {
  const ref = useRef(null);
  const pointer = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let t = 0;

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      canvas.width = w * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function draw() {
      const w = canvas.clientWidth;
      const h = height;
      ctx.clearRect(0, 0, w, h);
      const max = Math.max(1, ...topicCounts.map((c) => c.count));
      const cols = Math.max(1, topicCounts.length);
      const colW = w / cols;
      const gap = 14;
      for (let i = 0; i < cols; i++) {
        const count = topicCounts[i] ? topicCounts[i].count : 0;
        const strength = count / max;
        const cx = colW * i + colW / 2;
        for (let y = 28; y < h; y += gap) {
          for (let x = colW * i + gap / 2; x < colW * (i + 1); x += gap) {
            const dx = x - pointer.current.x;
            const dy = y - pointer.current.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            const near = d < 90 ? (1 - d / 90) * 3.2 : 0;
            const pulse = reduced ? 0 : Math.sin(t / 900 + x * 0.02 + y * 0.03) * 0.5;
            const r = Math.max(0.6, 1.1 + strength * 3.4 + near + pulse);
            const alpha = 0.25 + strength * 0.55 + (near > 0 ? 0.2 : 0);
            ctx.beginPath();
            ctx.fillStyle = i % 3 === 0 ? `rgba(200,16,46,${alpha})` : `rgba(22,21,19,${alpha})`;
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Topic label at the top of each column (the hero copy overlaps the foot).
        // Narrow columns get just the count — full labels would collide.
        ctx.fillStyle = 'rgba(22,21,19,0.75)';
        ctx.font = '700 11px Barlow, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          colW >= 64 ? `${topicCounts[i] ? topicCounts[i].topic : ''} · ${count}` : String(count),
          cx,
          17
        );
      }
    }

    function loop() {
      t += 16;
      draw();
      if (!reduced) raf = requestAnimationFrame(loop);
    }
    draw();
    if (!reduced) raf = requestAnimationFrame(loop);

    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
    function onLeave() {
      pointer.current = { x: -9999, y: -9999 };
    }
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [topicCounts, height]);

  return (
    <canvas
      ref={ref}
      className="wire-canvas"
      style={{ height }}
      role="img"
      aria-label="Halftone wire map: dot density shows how many stories each topic holds"
    />
  );
}
