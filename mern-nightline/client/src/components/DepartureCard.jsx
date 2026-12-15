import React from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, fmtDuration, fmtTime, inr } from '../api.js';
import ScoreGauge from './ScoreGauge.jsx';

// A timetable clipping: newsprint paper, halftone dots, a slight tilt, and
// the departure's Berth Fit Score gauge. Hover gets the SVG displacement
// wobble (disabled under prefers-reduced-motion).
export default function DepartureCard({ departure }) {
  const d = departure;
  return (
    <article className="departure-card disp">
      <p className="eyebrow mono">{d.trainName} · {d.coachType}</p>
      <h3><Link to={`/departures/${d._id}`}>{d.title}</Link></h3>
      <p className="route-line">{d.fromCity} <span aria-hidden="true">→</span> {d.toCity}</p>
      <p className="muted mono">
        {fmtDate(d.departsAt)} · dep {fmtTime(d.departsAt)} · {fmtDuration(d.durationMinutes)}
      </p>
      <p className="muted">
        Berths: {d.berthTypes.join(', ')} · {d.berthsLeft} of {d.berthsTotal} left
      </p>
      <p className="muted">Conductor {d.conductor?.name}
        {d.conductor?.ratingCount ? ` · ${Number(d.conductor.ratingAvg).toFixed(1)} from ${d.conductor.ratingCount}` : ' · new conductor'}
      </p>
      <div className="card-foot">
        <span className="price">{inr(d.priceInr)}</span>
        <ScoreGauge score={d.score} size="sm" />
      </div>
    </article>
  );
}
