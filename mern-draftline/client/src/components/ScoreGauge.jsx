import React from 'react';
// Blueprint ring gauge: the Draft Fit Score inside a dimension ring, plus the
// factor-by-factor breakdown (the maths is never hidden).
export default function ScoreGauge({ score, factors, showFactors = false, size = 'md', transitionName }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circ;
  return (
    <div className={`gauge gauge-${size}`} style={transitionName ? { viewTransitionName: transitionName } : undefined}>
      <svg viewBox="0 0 84 84" className="gauge-svg" role="img" aria-label={`Draft Fit score ${score} out of 100`}>
        <circle cx="42" cy="42" r={r} className="gauge-track" />
        <circle cx="42" cy="42" r={r} className="gauge-fill" strokeDasharray={`${filled} ${circ}`} transform="rotate(-90 42 42)" />
        <text x="42" y="37" className="gauge-num">{score}</text>
        <text x="42" y="56" className="gauge-of">/ 100</text>
      </svg>
      {showFactors && factors && (
        <ul className="factor-list">
          {factors.map((f) => (
            <li key={f.key} className="factor-row">
              <span className="factor-label">{f.label}</span>
              <span className="factor-bar" aria-hidden="true"><span style={{ width: `${(f.points / f.max) * 100}%` }} /></span>
              <span className="factor-points">{f.points}/{f.max}</span>
              <span className="factor-detail">{f.note || f.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
