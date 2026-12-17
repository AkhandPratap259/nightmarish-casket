import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtDate, fmtDuration, fmtTime, kartClassLabel, inr } from '../api.js';
import ScoreGauge from './ScoreGauge.jsx';

// A chunky clay card with a chequer flash. The title and gauge
// carry view-transition-names so list -> detail morphs as a shared element
// (E5 shared-element morph) where the View Transitions API exists; plain navigation otherwise,
// and never under prefers-reduced-motion.
export default function HeatCard({ heat }) {
  const d = heat;
  const navigate = useNavigate();
  const id = d._id || d.id;
  function open(e) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && document.startViewTransition) {
      e.preventDefault();
      document.startViewTransition(() => navigate(`/heats/${id}`));
    }
  }
  return (
    <article className="heat-card glass">
      <span className="clay-dot dot-a" aria-hidden="true" />
      <span className="chequer chequer-a" aria-hidden="true" />
      <p className="eyebrow mono">{kartClassLabel(d.kartClass)} · {d.difficulty} · grip index {d.gripIndex}</p>
      <h3>
        <Link to={`/heats/${id}`} onClick={open} style={{ viewTransitionName: `heat-title-${id}` }}>{d.title}</Link>
      </h3>
      <p className="heat-location">{d.location}</p>
      <p className="muted mono">
        {fmtDate(d.startsAt)} · {fmtTime(d.startsAt)} · {fmtDuration(d.durationMinutes)}
      </p>
      <p className="muted">
        Track features: {(d.features || []).join(', ') || 'standard circuit kit'} · {d.kartsLeft} of {d.kartsTotal} karts left
      </p>
      <p className="muted">Marshal {d.marshal?.name}
        {d.marshal?.ratingCount ? ` · ${Number(d.marshal.ratingAvg).toFixed(1)} from ${d.marshal.ratingCount}` : ' · new marshal'}
      </p>
      <div className="card-foot">
        <span className="price">{inr(d.priceInr)}</span>
        <ScoreGauge score={d.score} size="sm" transitionName={`heat-gauge-${id}`} />
      </div>
    </article>
  );
}
