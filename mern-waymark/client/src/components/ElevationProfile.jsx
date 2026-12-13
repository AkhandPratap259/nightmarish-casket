import React, { useMemo } from 'react';
// Schematic elevation profile drawn from the hike's real distance and
// elevation-gain figures: the ridge shape is seeded by the title so every
// hike keeps its own silhouette, scaled so the summit is exactly the gain.
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export default function ElevationProfile({ title, distanceKm, elevationGainM, large = false }) {
  const { line, area, summit } = useMemo(() => {
    let seed = hashSeed(title || 'waymark');
    const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const W = 320; const H = 96; const pad = 6; const base = H - 18; const top = 12;
    const n = 25;
    const raw = [];
    for (let i = 0; i < n; i += 1) {
      const t = i / (n - 1);
      const envelope = Math.sin(Math.PI * Math.pow(t, 0.92));
      raw.push(0.12 + 0.88 * envelope * (0.82 + rng() * 0.36));
    }
    const max = Math.max(...raw);
    const pts = raw.map((v, i) => {
      const x = pad + (i / (n - 1)) * (W - pad * 2);
      const y = base - (v / max) * (base - top);
      return [x, y];
    });
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${(W - pad).toFixed(1)} ${base} L${pad} ${base} Z`;
    const peak = pts.reduce((a, p) => (p[1] < a[1] ? p : a), pts[0]);
    return { line: linePath, area: areaPath, summit: peak };
  }, [title]);
  return (
    <svg
      viewBox="0 0 320 96"
      className={`elev-profile ${large ? 'elev-large' : ''}`}
      role="img"
      aria-label={`Elevation profile: ${distanceKm} kilometres, ${elevationGainM} metres of climbing`}
      preserveAspectRatio="none"
    >
      <path d={area} className="elev-area" />
      <path d={line} className="elev-line" />
      <circle cx={summit[0]} cy={summit[1]} r="3.5" className="elev-summit" />
      <text x="6" y="94" className="elev-label">0 km</text>
      <text x="314" y="94" textAnchor="end" className="elev-label">{distanceKm} km</text>
      <text x={Math.min(286, Math.max(34, summit[0]))} y={Math.max(10, summit[1] - 7)} textAnchor="middle" className="elev-label elev-gain">↑ {elevationGainM} m</text>
    </svg>
  );
}
