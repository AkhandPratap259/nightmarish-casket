import React, { useEffect, useRef } from 'react';

// Generative route-signal canvas (Design DNA D17). Every waveform is drawn
// from a real departure returned by the API: amplitude scales with berths
// still open, frequency with journey duration, colour with the Berth Fit
// Score. It is a schematic of the timetable data, not a recorded signal.
function colourFor(score) {
  if (score >= 80) return '#7dff9a';
  if (score >= 60) return '#ffb000';
  return '#ff7a59';
}

export default function SignalCanvas({ departures = [], height = 260, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let phase = 0;

    function draw() {
      const parent = canvas.parentElement;
      const width = Math.max(280, parent ? parent.clientWidth : 800);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== width * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      // Terminal grid
      ctx.strokeStyle = 'rgba(125,255,154,0.10)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 0; y <= height; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }

      const rows = departures.slice(0, 8);
      if (!rows.length) {
        ctx.fillStyle = 'rgba(242,234,216,0.65)';
        ctx.font = '13px ui-monospace, monospace';
        ctx.fillText('NO SIGNAL — awaiting departures…', 16, height / 2);
        return;
      }
      const laneH = height / rows.length;
      rows.forEach((d, i) => {
        const midY = laneH * i + laneH / 2;
        const amp = 3 + (d.berthsTotal ? (d.berthsLeft / d.berthsTotal) : 0) * (laneH / 2 - 4);
        const freq = 1.2 + (d.durationMinutes / 240); // longer journey, tighter wave
        ctx.strokeStyle = colourFor(d.score || 0);
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = i === 0 ? 2.4 : 1.6;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const t = x / width;
          const envelope = Math.sin(t * Math.PI);
          const y = midY + Math.sin(t * Math.PI * 2 * freq + phase + i * 0.7) * amp * envelope;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(242,234,216,0.8)';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(`${d.fromCity} → ${d.toCity}`, 10, midY - amp - 3 > laneH * i + 11 ? midY - amp - 3 : laneH * i + 11);
      });
    }

    draw();
    if (reduced) return undefined;
    let last = 0;
    const tick = (now) => {
      if (now - last > 50) { phase += 0.035; draw(); last = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [departures, height]);

  return (
    <figure className={`signal-figure ${className}`}>
      <canvas ref={ref} className="signal-canvas" role="img"
        aria-label={`Route-signal schematic drawn from ${departures.length} live departures: amplitude from berths open, frequency from journey duration, colour from Berth Fit Score`} />
      <figcaption className="signal-caption">
        Route-signal schematic, drawn live from the departures API — amplitude = berths open,
        frequency = journey duration, colour = Berth Fit Score. Schematic, not a recorded signal.
      </figcaption>
    </figure>
  );
}
