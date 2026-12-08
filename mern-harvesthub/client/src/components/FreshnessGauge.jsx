// Transparent 0-100 Freshness & Value gauge: the score plus every factor
// and its points, so the number is never a mystery.
export default function FreshnessGauge({ freshness, compact = false }) {
  if (!freshness) return null;
  const { score, factors, verdict } = freshness;
  const pct = Math.max(0, Math.min(100, score));
  return (
    <div className={`gauge ${compact ? 'gauge-compact' : ''}`}>
      <div className="gauge-head">
        <span className="gauge-score" aria-label={`Freshness score ${score} out of 100`}>{score}</span>
        <span className="gauge-outof">/ 100</span>
        <span className="gauge-verdict">{verdict}</span>
      </div>
      <div className="gauge-bar" role="img" aria-label={`Freshness score ${score} out of 100`}>
        <span className="gauge-fill" style={{ width: `${pct}%` }} />
        <span className="gauge-tick" style={{ left: '35%' }} />
        <span className="gauge-tick" style={{ left: '60%' }} />
        <span className="gauge-tick" style={{ left: '80%' }} />
      </div>
      {!compact && (
        <ul className="gauge-factors">
          {factors.map((f) => (
            <li key={f.key}>
              <span className="factor-label">{f.label}</span>
              <span className="factor-track"><span className="factor-fill" style={{ width: `${(f.points / f.max) * 100}%` }} /></span>
              <span className="factor-points">{f.points}<small>/{f.max}</small></span>
              <span className="factor-detail">{f.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
