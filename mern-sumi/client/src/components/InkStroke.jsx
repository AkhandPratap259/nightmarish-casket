import React from 'react';
// A live ink stroke drawn from real session data: the curve is seeded by the
// session title, its sweep scales with durationMinutes and its taper with the
// seats still open, so no two sessions paint the same stroke. Schematic, not
// a recording of an actual brush (the README says so).
function seedFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
}
export default function InkStroke({ session, className = '' }) {
  const rand = seedFrom(session.title || 'sumi');
  const phase = rand() * Math.PI * 2;
  const sweep = 12 + Math.min(26, (session.durationMinutes || 60) / 6);
  const taper = session.seatsTotal ? session.seatsLeft / session.seatsTotal : 0.5;
  const pts = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const x = 8 + t * 284;
    const y = 62 - Math.sin(t * Math.PI) * sweep + Math.sin(t * 7 + phase) * 4.5;
    pts.push([x, y]);
  }
  const top = pts.map(([x, y], i) => {
    const t = i / 24;
    const w = Math.sin(Math.min(1, t * 1.12) * Math.PI) * (3 + taper * 6.5) + 0.5;
    return `${x.toFixed(1)},${(y - w).toFixed(1)}`;
  });
  const bottom = pts.slice().reverse().map(([x, y], i) => {
    const t = 1 - i / 24;
    const w = Math.sin(Math.min(1, t * 1.12) * Math.PI) * (3 + taper * 6.5) + 0.5;
    return `${x.toFixed(1)},${(y + w).toFixed(1)}`;
  });
  const pressure = pts.map(([x, y]) => `${x.toFixed(1)},${(104 - (58 - y) * 0.32).toFixed(1)}`).join(' ');
  return (
    <svg className={`ink-stroke ${className}`} viewBox="0 0 300 116" role="img"
      aria-label={`Ink stroke for ${session.title}: ${session.durationMinutes} minutes, ${session.seatsLeft} of ${session.seatsTotal} seats open`}>
      <polygon points={`${top.join(' ')} ${bottom.join(' ')}`} className="ink-stroke-body" />
      <polyline points={pressure} className="ink-pressure" fill="none" />
      <circle cx={pts[20][0]} cy={pts[20][1] + 26} r="2.4" className="ink-drop" />
      <circle cx={pts[8][0]} cy={pts[8][1] + 32} r="1.6" className="ink-drop" />
    </svg>
  );
}
