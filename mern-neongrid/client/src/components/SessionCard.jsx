import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtDate, fmtDuration, fmtTime, genreLabel, inr } from '../api.js';
import ScoreGauge from './ScoreGauge.jsx';

// Synthwave magazine card: neon top rule, plain link for keyboard clarity.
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
    <article className="session-card">
      <span className="shape shape-circle" aria-hidden="true" />
      <p className="eyebrow mono">{genreLabel(d.genre)} · {d.difficulty} · cabinet-condition index {d.cabinetIndex}</p>
      <h3>
        <Link to={`/sessions/${id}`} onClick={open} style={{ viewTransitionName: `session-title-${id}` }}>{d.title}</Link>
      </h3>
      <p className="session-location">{d.location}</p>
      <p className="muted mono">
        {fmtDate(d.startsAt)} · {fmtTime(d.startsAt)} · {fmtDuration(d.durationMinutes)}
      </p>
      <p className="muted">
        Line-up: {(d.features || []).join(', ') || 'standard line-up'} · {d.stationsLeft} of {d.stationsTotal} stations open
      </p>
      <p className="muted">Host {d.host?.name}
        {d.host?.ratingCount ? ` · ${Number(d.host.ratingAvg).toFixed(1)} from ${d.host.ratingCount}` : ' · new host'}
      </p>
      <div className="card-foot">
        <span className="price">{inr(d.priceInr)}</span>
        <ScoreGauge score={d.score} size="sm" transitionName={`session-gauge-${id}`} />
      </div>
    </article>
  );
}
