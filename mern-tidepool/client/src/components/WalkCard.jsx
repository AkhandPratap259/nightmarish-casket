import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fmtDate, fmtDuration, fmtTime, habitatLabel, inr } from '../api.js';
import ScoreGauge from './ScoreGauge.jsx';

// A frosted aurora-glass card with chrome bubbles. The title and gauge
// carry view-transition-names so list -> detail morphs as a shared element
// (D8) where the View Transitions API exists; plain navigation otherwise,
// and never under prefers-reduced-motion.
export default function WalkCard({ walk }) {
  const d = walk;
  const navigate = useNavigate();
  const id = d._id || d.id;
  function open(e) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && document.startViewTransition) {
      e.preventDefault();
      document.startViewTransition(() => navigate(`/walks/${id}`));
    }
  }
  return (
    <article className="walk-card glass">
      <span className="chrome-bubble bubble-a" aria-hidden="true" />
      <span className="sparkle sparkle-a" aria-hidden="true" />
      <p className="eyebrow mono">{habitatLabel(d.habitat)} · {d.difficulty} · tide {d.tideHeightM} m</p>
      <h3>
        <Link to={`/walks/${id}`} onClick={open} style={{ viewTransitionName: `walk-title-${id}` }}>{d.title}</Link>
      </h3>
      <p className="walk-location">{d.location}</p>
      <p className="muted mono">
        {fmtDate(d.startsAt)} · {fmtTime(d.startsAt)} · {fmtDuration(d.durationMinutes)}
      </p>
      <p className="muted">
        Looking for: {(d.speciesFocus || []).join(', ') || 'whatever the tide leaves'} · {d.spotsLeft} of {d.spotsTotal} spots left
      </p>
      <p className="muted">Guide {d.guide?.name}
        {d.guide?.ratingCount ? ` · ${Number(d.guide.ratingAvg).toFixed(1)} from ${d.guide.ratingCount}` : ' · new guide'}
      </p>
      <div className="card-foot">
        <span className="price">{inr(d.priceInr)}</span>
        <ScoreGauge score={d.score} size="sm" transitionName={`walk-gauge-${id}`} />
      </div>
    </article>
  );
}
