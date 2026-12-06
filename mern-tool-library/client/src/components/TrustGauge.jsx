import React from 'react';
// Blueprint dial for the transparent 0–100 trust score: navy face, cyan arc,
// mono numerals, tick marks — with the factor-by-factor breakdown shown.
export default function TrustGauge({ trust }) {
  if (!trust) return null;
  const r = 52, c = 2 * Math.PI * r;
  const off = c * (1 - trust.score / 100);
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180;
    const x1 = 65 + Math.sin(a) * 60, y1 = 65 - Math.cos(a) * 60;
    const x2 = 65 + Math.sin(a) * 56, y2 = 65 - Math.cos(a) * 56;
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="gauge-tick" />;
  });
  return (
    <div className="gauge-wrap">
      <svg className="gauge" viewBox="0 0 130 130" role="img" aria-label={`Trust score ${trust.score} out of 100`}>
        <circle cx="65" cy="65" r="63" className="gauge-face" />
        {ticks}
        <circle cx="65" cy="65" r={r} fill="none" stroke="var(--cyan-dim)" strokeWidth="8" />
        <circle cx="65" cy="65" r={r} fill="none" stroke="var(--cyan)" strokeWidth="8" strokeLinecap="butt" strokeDasharray={c} strokeDashoffset={off} transform="rotate(-90 65 65)" />
        <text x="65" y="62" textAnchor="middle" className="gauge-num">{trust.score}</text>
        <text x="65" y="82" textAnchor="middle" className="gauge-cap">TRUST / 100</text>
      </svg>
      <ul className="factors">
        {trust.factors.map(f => (
          <li key={f.name}><span>{f.name}</span><strong>{f.points > 0 ? `+${f.points}` : f.points}{f.max ? ` / ${f.max}` : ''}</strong><small>{f.detail}</small></li>
        ))}
      </ul>
    </div>
  );
}
