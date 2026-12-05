// SVG credibility gauge: an arc that fills in mechanical steps to the score.
export default function CredGauge({ score = 0, band = 'Unverified', size = 148 }) {
  const r = 58;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, score / 100));
  const color = score >= 75 ? '#1d7a3a' : score >= 45 ? '#8a6d00' : score >= 20 ? '#c8102e' : '#6b675f';
  return (
    <div className="gauge" role="img" aria-label={`Credibility score ${score} out of 100 — ${band}`}>
      <svg width={size} height={size} viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#d8d2c2" strokeWidth="11" />
        <circle
          cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="11"
          strokeDasharray={`${frac * c} ${c}`}
          strokeLinecap="butt"
          transform="rotate(-90 70 70)"
          className="gauge-arc"
        />
        <text x="70" y="66" textAnchor="middle" className="gauge-num">{score}</text>
        <text x="70" y="86" textAnchor="middle" className="gauge-den">/ 100</text>
      </svg>
      <div className="gauge-band" style={{ color }}>{band}</div>
    </div>
  );
}
