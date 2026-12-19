import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtDate, fmtDuration, fmtTime, techniqueLabel, inr } from '../api.js';
import ScoreGauge from './ScoreGauge.jsx';

// Bauhaus riso card: misregistered offset shadow, plain link for keyboard clarity.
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
      <p className="eyebrow mono">{techniqueLabel(d.technique)} · {d.difficulty} · coverage index {d.coverageIndex}</p>
      <h3>
        <Link to={`/sessions/${id}`} onClick={open} style={{ viewTransitionName: `session-title-${id}` }}>{d.title}</Link>
      </h3>
      <p className="session-location">{d.location}</p>
      <p className="muted mono">
        {fmtDate(d.startsAt)} · {fmtTime(d.startsAt)} · {fmtDuration(d.durationMinutes)}
      </p>
      <p className="muted">
        Press kit: {(d.features || []).join(', ') || 'standard press kit'} · {d.bedsLeft} of {d.bedsTotal} press beds open
      </p>
      <p className="muted">Printmaker {d.printmaker?.name}
        {d.printmaker?.ratingCount ? ` · ${Number(d.printmaker.ratingAvg).toFixed(1)} from ${d.printmaker.ratingCount}` : ' · new printmaker'}
      </p>
      <div className="card-foot">
        <span className="price">{inr(d.priceInr)}</span>
        <ScoreGauge score={d.score} size="sm" transitionName={`session-gauge-${id}`} />
      </div>
    </article>
  );
}
