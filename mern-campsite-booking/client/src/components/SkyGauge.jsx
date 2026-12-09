// Transparent Sky & Stay score: an SVG arc gauge plus the factor-by-factor
// breakdown, so the maths behind the number is always visible.
export default function SkyGauge({ sky, compact = false }) {
  if (!sky) return null;
  const R = 52;
  const C = Math.PI * R; // half circumference
  const frac = Math.max(0, Math.min(100, sky.score)) / 100;
  return (
    <div className={`sky-gauge ${compact ? 'compact' : ''}`}>
      <div className="gauge-wrap" role="img" aria-label={`Sky and stay score ${sky.score} out of 100`}>
        <svg viewBox="0 0 120 68" className="gauge-svg" aria-hidden="true">
          <path d="M 8 64 A 52 52 0 0 1 112 64" fill="none" stroke="rgba(147,164,196,0.25)" strokeWidth="9" strokeLinecap="round" />
          <path d="M 8 64 A 52 52 0 0 1 112 64" fill="none" stroke="url(#gaugeGrad)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} />
          <defs>
            <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7dd8ff" />
              <stop offset="55%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#ff2e88" />
            </linearGradient>
          </defs>
        </svg>
        <div className="gauge-centre">
          <span className="gauge-score">{sky.score}</span>
          <span className="gauge-of">/ 100</span>
        </div>
      </div>
      <p className="gauge-caption">Sky &amp; Stay score</p>
      {!compact && (
        <ul className="gauge-factors">
          {sky.factors.map((f) => (
            <li key={f.key}>
              <div className="factor-head">
                <span>{f.label}</span>
                <span className="factor-points">{f.points}<span className="factor-max"> / {f.max}</span></span>
              </div>
              <div className="factor-bar" aria-hidden="true"><span style={{ width: `${(f.points / f.max) * 100}%` }} /></div>
              <small>{f.detail}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
