import React from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, fmtTime, inr, SCRIPT_GLYPH } from '../api.js';
import InkStroke from './InkStroke.jsx';
import ScoreGauge from './ScoreGauge.jsx';

// A washi tile: torn top edge, a tape corner, vertical script strip and the
// session's own ink stroke.
export default function SessionCard({ session }) {
  return (
    <article className="session-card">
      <span className="tape tape-tl" aria-hidden="true" />
      <span className="vertical-strip" aria-hidden="true">{SCRIPT_GLYPH[session.script] || '墨'} {session.script}</span>
      <div className="session-card-body">
        <p className="eyebrow">{session.script} · {session.level}</p>
        <h3><Link to={`/sessions/${session._id}`}>{session.title}</Link></h3>
        <InkStroke session={session} />
        <p className="muted">{session.city} · {fmtDate(session.startsAt)} {fmtTime(session.startsAt)} · {session.durationMinutes} min</p>
        <p className="muted">with {session.instructor?.name} · {session.seatsLeft} of {session.seatsTotal} seats left</p>
        <div className="card-foot">
          <span className="price">{inr(session.priceInr)}</span>
          <ScoreGauge score={session.score} size="sm" />
        </div>
      </div>
    </article>
  );
}
