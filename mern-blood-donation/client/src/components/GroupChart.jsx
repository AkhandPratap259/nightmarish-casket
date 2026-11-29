import { GROUP_COLOURS } from '../data/content.js';

// Per-group inventory bars drawn from the REAL inventory summary API.
export default function GroupChart({ perGroup = [] }) {
  const max = Math.max(1, ...perGroup.map((g) => g.available));
  if (!perGroup.length) return <p className="muted">No inventory data yet.</p>;
  return (
    <div role="img" aria-label="Available blood units per blood group">
      {perGroup.map((g) => (
        <div className="bar-row" key={g.bloodGroup}>
          <span>{g.bloodGroup}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(g.available / max) * 100}%`, background: GROUP_COLOURS[g.bloodGroup] }} />
          </div>
          <span>{g.available}{g.lowStock ? ' ⚠ low' : ''}{g.expiringSoon ? ` · ${g.expiringSoon} expiring soon` : ''}</span>
        </div>
      ))}
    </div>
  );
}
