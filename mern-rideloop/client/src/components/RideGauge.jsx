// Transparent Ride Score: an SVG arc gauge plus the factor-by-factor
// breakdown, so the maths behind the number is always visible.
export default function RideGauge({ score, compact = false }) {
  if (!score) return null;
  const R = 52;
  const C = Math.PI * R; // half circumference
  const frac = Math.max(0, Math.min(100, score.score)) / 100;
  return (
    <div className={`ride-gauge ${compact ? 'compact' : ''}`}>
      <div className="gauge-wrap" role="img" aria-label={`Ride score ${score.score} out of 100`}>
        <svg viewBox="0 0 120 68" className="gauge-svg" aria-hidden="true">
          <path d="M 8 64 A 52 52 0 0 1 112 64" fill="none" stroke="rgba(33, 24, 18, 0.14)" strokeWidth="9" strokeLinecap="round" />
          <path d="M 8 64 A 52 52 0 0 1 112 64" fill="none" stroke="url(#rideGaugeGrad)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${C * frac} ${C}`} />
          <defs>
            <linearGradient id="rideGaugeGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ff8fb3" />
              <stop offset="55%" stopColor="#7c5cff" />
              <stop offset="100%" stopColor="#1fa37c" />
            </linearGradient>
          </defs>
        </svg>
        <div className="gauge-centre">
          <span className="gauge-score">{score.score}</span>
          <span className="gauge-of">/ 100</span>
        </div>
      </div>
      <p className="gauge-caption">Ride score</p>
      {!compact && (
        <ul className="gauge-factors">
          {score.factors.map((f) => (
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
