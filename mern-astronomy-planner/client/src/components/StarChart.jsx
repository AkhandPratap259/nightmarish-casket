import { TYPE_COLOURS } from '../config.js';
// Data-driven SVG star chart: RA (0–24h) across, Dec (-90..+90) down; size by magnitude, colour by type.
export default function StarChart({ objects = [], onSelect }) {
  const W = 960, H = 480, pad = 28;
  const x = (ra) => pad + (ra / 24) * (W - pad * 2);
  const y = (dec) => pad + ((90 - dec) / 180) * (H - pad * 2);
  const r = (mag) => Math.max(2.5, Math.min(11, 11 - (mag + 1.5) * 0.9));
  return (
    <svg className="star-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Star chart of the catalogue by right ascension and declination">
      {[-60, -30, 0, 30, 60].map((d) => <line key={d} x1={pad} x2={W - pad} y1={y(d)} y2={y(d)} stroke="rgba(180,195,255,.12)" />)}
      {[0, 6, 12, 18, 24].map((h) => <line key={h} x1={x(h)} x2={x(h)} y1={pad} y2={H - pad} stroke="rgba(180,195,255,.12)" />)}
      <ellipse cx={W / 2} cy={H / 2} rx={W / 2 - pad} ry={H / 2 - pad} fill="none" stroke="#22d3ee" strokeOpacity=".35" strokeDasharray="4 4" />
      {objects.map((o) => (
        <g key={o._id || o.catalogueId} onClick={() => onSelect && onSelect(o)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
          <circle cx={x(o.raHours)} cy={y(o.decDeg)} r={r(o.magnitude)} fill={TYPE_COLOURS[o.type] || '#fff'} opacity=".9">
            <title>{`${o.name} (${o.catalogueId}) — mag ${o.magnitude}, ${o.constellation}`}</title>
          </circle>
        </g>
      ))}
      {objects.filter((o) => o.magnitude < 2).map((o) => (
        <text key={`label-${o._id || o.catalogueId}`} x={x(o.raHours) + 12} y={y(o.decDeg) + 4} fill="#eef2ff" fontSize="12" fontFamily="JetBrains Mono, monospace" paintOrder="stroke" stroke="#04071a" strokeWidth="4" strokeLinejoin="round" pointerEvents="none">{o.name}</text>
      ))}
      <text x={pad} y={H - 6} fill="#aab4d8" fontSize="11">RA 0h → 24h</text>
      <text x={W - pad} y={H - 6} fill="#aab4d8" fontSize="11" textAnchor="end">Dec +90° top · −90° bottom</text>
    </svg>
  );
}
