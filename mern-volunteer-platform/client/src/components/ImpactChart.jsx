import React, { useEffect, useState } from 'react';

// Data-driven visual: hours by cause as animated bars, plus a six-month
// trend drawn from the volunteer's real verified-hours ledger.
export function HoursByCauseChart({ data = [] }) {
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAnimate(true), 80);
    return () => clearTimeout(t);
  }, []);
  const max = Math.max(1, ...data.map((d) => d.hours));
  const total = data.reduce((n, d) => n + d.hours, 0);
  if (!total) {
    return <p className="muted">No verified hours yet — complete a shift and your chart grows here.</p>;
  }
  return (
    <div className="chart" role="img" aria-label={`Verified hours by cause, ${total} hours in total`}>
      {data.filter((d) => d.hours > 0).map((d) => (
        <div className="chart-row" key={d.cause}>
          <span>{d.cause}</span>
          <div className="chart-track">
            <div
              className="chart-fill"
              style={{ width: animate ? `${(d.hours / max) * 100}%` : '0%', background: d.colour }}
            />
          </div>
          <span className="chart-val">{d.hours}h</span>
        </div>
      ))}
      <p className="small muted" style={{ marginTop: 8 }}>{total} verified hours in total</p>
    </div>
  );
}

export function MonthlyTrend({ trend = [] }) {
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setAnimate(true), 80);
    return () => clearTimeout(t);
  }, []);
  const max = Math.max(1, ...trend.map((t) => t.hours));
  return (
    <div className="trend" role="img" aria-label="Verified hours per month over the last six months">
      {trend.map((t) => (
        <div className="trend-col" key={t.month}>
          <span className="small" style={{ fontWeight: 700 }}>{t.hours}h</span>
          <div
            className="trend-bar"
            style={{ height: animate ? `${Math.max(6, (t.hours / max) * 88)}px` : '6px' }}
          />
          <span className="trend-label">{t.month}</span>
        </div>
      ))}
    </div>
  );
}
