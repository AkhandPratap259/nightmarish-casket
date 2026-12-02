import React from 'react';

// Data-driven SVG chart: the member's credit balance over time, drawn
// from their real ledger series. Animates when the data changes.
export default function CreditChart({ series = [] }) {
  if (!series || series.length < 2) {
    return (
      <div className="empty" style={{ padding: '28px 16px' }}>
        <h3>Your balance story starts here</h3>
        <p style={{ margin: 0 }}>Complete your first exchange and this chart will trace your credits over time.</p>
      </div>
    );
  }
  const W = 560;
  const H = 180;
  const PAD = 28;
  const balances = series.map((s) => s.balance);
  const min = Math.min(...balances, 0);
  const max = Math.max(...balances, 1);
  const span = max - min || 1;
  const xs = (i) => PAD + (i / (series.length - 1)) * (W - PAD * 2);
  const ys = (v) => H - PAD - ((v - min) / span) * (H - PAD * 2);
  const line = series.map((s, i) => `${i === 0 ? 'M' : 'L'}${xs(i).toFixed(1)},${ys(s.balance).toFixed(1)}`).join(' ');
  const area = `${line} L${xs(series.length - 1).toFixed(1)},${H - PAD} L${xs(0).toFixed(1)},${H - PAD} Z`;
  const last = series[series.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Credit balance chart, currently ${last.balance} credits`}>
      <defs>
        <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff5da2" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#2f6bff" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((f) => {
        const v = min + span * f;
        return (
          <g key={f}>
            <line x1={PAD} x2={W - PAD} y1={ys(v)} y2={ys(v)} stroke="rgba(27,20,48,0.12)" strokeDasharray="3 5" />
            <text x={W - PAD + 4} y={ys(v) + 4} fontSize="11" fill="#4c4468">{v.toFixed(0)}</text>
          </g>
        );
      })}
      <path d={area} fill="url(#chartFill)" />
      <path d={line} fill="none" stroke="#ff5da2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {series.map((s, i) => (
        <circle key={i} cx={xs(i)} cy={ys(s.balance)} r={i === series.length - 1 ? 6 : 3.5}
          fill={s.type === 'earn' || s.type === 'welcome' ? '#00b39a' : s.type === 'hold' ? '#ffb000' : '#ff5da2'}
          stroke="#1b1430" strokeWidth="1.5" />
      ))}
      <text x={PAD} y={18} fontSize="12" fontWeight="700" fill="#4c4468">Credits over time</text>
    </svg>
  );
}
