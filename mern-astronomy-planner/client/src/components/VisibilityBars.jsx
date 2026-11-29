import { MONTH_NAMES } from '../config.js';
export default function VisibilityBars({ data = [] }) {
  return (
    <div role="img" aria-label="Average visibility score by month">
      {data.map((d) => (
        <div className="bar-row" key={d.month}>
          <span>{MONTH_NAMES[d.month - 1].slice(0, 3)}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${d.averageScore}%` }} /></div>
          <strong>{d.averageScore}</strong>
        </div>
      ))}
    </div>
  );
}
