import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtDate, fmtDuration, fmtTime, disciplineLabel, inr } from '../api.js';
import ScoreGauge from './ScoreGauge.jsx';

// A Swiss-grid sheet card with blueprint dimension marks. Route changes
// use the E8 glitch cut in App; cards stay plain links for keyboard clarity.
export default function SessionCard({ session }) {
  const d = session;
  const navigate = useNavigate();
  const id = d._id || d.id;
  function open(e) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && document.startViewTransition) {
      e.preventDefault();
      document.startViewTransition(() => navigate(`/sessions/${id}`));
    }
  }
  return (
    <article className="session-card glass">
      <span className="sheet-corner" aria-hidden="true" />
      <span className="dimension-mark" aria-hidden="true" />
      <p className="eyebrow mono">{disciplineLabel(d.discipline)} · {d.difficulty} · detail index {d.detailIndex}</p>
      <h3>
        <Link to={`/sessions/${id}`} onClick={open} style={{ viewTransitionName: `session-title-${id}` }}>{d.title}</Link>
      </h3>
      <p className="session-location">{d.location}</p>
      <p className="muted mono">
        {fmtDate(d.startsAt)} · {fmtTime(d.startsAt)} · {fmtDuration(d.durationMinutes)}
      </p>
      <p className="muted">
        Studio kit: {(d.features || []).join(', ') || 'standard studio kit'} · {d.seatsLeft} of {d.seatsTotal} seats left
      </p>
      <p className="muted">Architect {d.architect?.name}
        {d.architect?.ratingCount ? ` · ${Number(d.architect.ratingAvg).toFixed(1)} from ${d.architect.ratingCount}` : ' · new architect'}
      </p>
      <div className="card-foot">
        <span className="price">{inr(d.priceInr)}</span>
        <ScoreGauge score={d.score} size="sm" transitionName={`session-gauge-${id}`} />
      </div>
    </article>
  );
}
