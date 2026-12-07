import Scramble from './Scramble.jsx';
// Transparent 0-100 team-balance score with the factor breakdown.
export default function BalanceGauge({ balance }) {
  if (!balance) return <p className="drop-hint">No balance computed yet.</p>;
  const { score, factors, verdict } = balance;
  const r = 52, c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div>
      <div className="gauge-wrap">
        <svg className="gauge-dial" viewBox="0 0 132 132" role="img" aria-label={`Team balance score ${score} out of 100`}>
          <circle className="dial-bg" cx="66" cy="66" r={r} />
          <circle className="dial-fg" cx="66" cy="66" r={r} strokeDasharray={c} strokeDashoffset={offset} />
          <text x="66" y="62" textAnchor="middle"><Scramble text={String(score)} /></text>
          <text x="66" y="86" textAnchor="middle" style={{ fontSize: 12, fontFamily: "'DM Sans', sans-serif", fontWeight: 700 }}>OUT OF 100</text>
        </svg>
        <ul className="factors">
          {factors.map((f) => (
            <li key={f.key}>
              <div className="factor-top"><span>{f.label}</span><span>{f.points} / {f.max}</span></div>
              <div className="factor-bar" role="img" aria-label={`${f.label}: ${f.points} of ${f.max}`}><i style={{ width: `${(f.points / f.max) * 100}%` }} /></div>
              <div className="factor-detail">{f.detail}</div>
            </li>
          ))}
        </ul>
      </div>
      <p className="verdict">{verdict}</p>
    </div>
  );
}
