import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { techniqueLabel, fmtDate, fmtTime, inr, sessionsApi, TECHNIQUES } from '../api.js';
import SessionCard from '../components/SessionCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 46: A9 Bauhaus primaries + A19 risograph overprint; B10 kanban lanes
// by technique with a B1 bento score explainer; D19 CSS 3D carousel of
// featured press sessions under a D2 cursor spotlight; E3 slide-stack
// route transition lives in App/styles. F6 precise minimal motion.
const SHAPES = ['shape-circle', 'shape-square', 'shape-triangle'];
export default function Landing() {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [index, setIndex] = useState(0);
  const heroRef = useRef(null);

  useEffect(() => {
    sessionsApi.list({ sort: 'score' })
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e.message));
  }, []);

  const featured = (sessions || []).slice(0, 5);
  const bedsOpen = (sessions || []).reduce((s, x) => s + x.bedsLeft, 0);
  const current = featured.length ? featured[((index % featured.length) + featured.length) % featured.length] : null;

  function onSpotlight(e) {
    const node = heroRef.current;
    if (!node) return;
    const r = node.getBoundingClientRect();
    node.style.setProperty('--spot-x', `${e.clientX - r.left}px`);
    node.style.setProperty('--spot-y', `${e.clientY - r.top}px`);
  }

  return (
    <main id="main" className="wrap page landing" tabIndex={-1}>
      <section className="hero spotlight" ref={heroRef} onPointerMove={onSpotlight} aria-label="Blockprint introduction">
        <div className="bauhaus-shapes" aria-hidden="true">
          <span className="shape-circle big" /><span className="shape-square big" /><span className="shape-triangle big" />
        </div>
        <div className="hero-copy">
          <p className="eyebrow mono">Printmaking studio · {sessions ? `${sessions.length} sessions / ${bedsOpen} press beds open` : 'inking the drums…'}</p>
          <h1>Ink it.<br />Register it.<br /><span className="red">Pull the print.</span></h1>
          <p className="hero-lede">
            Blockprint books press beds at printmaking studios — risograph posters,
            letterpress lockups, screenprint masterclasses, etching clinics — each
            scored transparently against your technique, the ink-coverage window
            and your comfort length.
          </p>
          <div className="hero-actions">
            <Link to="/sessions" className="btn">Browse sessions</Link>
            <Link to="/register" className="btn btn-ghost">Join Blockprint</Link>
          </div>
          <p className="muted mono">Move your cursor — the spotlight follows the press bed. Featured sessions rotate on the carousel.</p>
        </div>

        <div className="carousel-wrap" aria-label="Featured press sessions carousel">
          {current ? (
            <>
              <div className="carousel-stage">
                <div className="carousel-ring" style={{ transform: `rotateY(${-index * (360 / Math.max(1, featured.length))}deg)` }}>
                  {featured.map((s, i) => {
                    const angle = i * (360 / featured.length);
                    const active = s._id === current._id;
                    return (
                      <article
                        key={s._id}
                        className={`carousel-card riso ${active ? 'is-front' : ''}`}
                        style={{ transform: `rotateY(${angle}deg) translateZ(var(--carousel-r, 260px))` }}
                        aria-hidden={!active}
                      >
                        <span className={`shape ${SHAPES[i % 3]}`} aria-hidden="true" />
                        <p className="eyebrow mono">{techniqueLabel(s.technique)} · {s.difficulty}</p>
                        <h2>{active ? <Link to={`/sessions/${s._id}`}>{s.title}</Link> : s.title}</h2>
                        <p className="muted">{s.location} · {fmtDate(s.startsAt)} {fmtTime(s.startsAt)}</p>
                        <p className="mono">coverage {s.coverageIndex} · {s.bedsLeft}/{s.bedsTotal} beds · {inr(s.priceInr)}</p>
                        {active && <ScoreGauge score={s.score} size="sm" />}
                      </article>
                    );
                  })}
                </div>
              </div>
              <div className="carousel-controls">
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setIndex((i) => i - 1)} aria-label="Previous featured session">← Prev</button>
                <span className="mono" role="status">{current.title} — fit {current.score}/100</span>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setIndex((i) => i + 1)} aria-label="Next featured session">Next →</button>
              </div>
            </>
          ) : <p className="muted mono">{error || 'INKING THE DRUMS…'}</p>}
        </div>
      </section>

      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <section aria-label="Sessions by technique">
        <h2 className="section-title">Press lanes, by technique</h2>
        {!sessions && <p className="muted mono">INKING THE DRUMS…</p>}
        <div className="lanes lanes-technique">
          {TECHNIQUES.map((t) => {
            const lane = (sessions || []).filter((s) => s.technique === t);
            return (
              <section key={t} className={`lane lane-${t}`} aria-label={techniqueLabel(t)}>
                <h3>{techniqueLabel(t)} <span className="lane-count">{lane.length}</span></h3>
                {lane.map((s) => <SessionCard key={s._id} session={s} />)}
                {sessions && lane.length === 0 && <p className="muted lane-empty">No sessions here yet.</p>}
              </section>
            );
          })}
        </div>
      </section>

      <section className="bento" aria-label="How the Press Fit Score works">
        <h2 className="section-title">The Press Fit Score, in the open</h2>
        <div className="bento-grid">
          <article className="bento-tile tile-red"><strong>30</strong><h3>Technique affinity</h3><p>Your preferred technique matches the session — risograph people get risograph points.</p></article>
          <article className="bento-tile tile-blue"><strong>25</strong><h3>Ink-coverage window</h3><p>Coverage index 70–90 is the sweet spot: rich ink, not flooded. Outside it scores less, honestly.</p></article>
          <article className="bento-tile tile-yellow"><strong>20</strong><h3>Session-length comfort</h3><p>Inside your comfort minutes scores full; longer sessions scale down, never to zero.</p></article>
          <article className="bento-tile"><strong>15</strong><h3>Printmaker rating</h3><p>From real member reviews, recomputed across every session they lead.</p></article>
          <article className="bento-tile"><strong>10</strong><h3>Press beds open</h3><p>Claimed atomically — two members racing for the last bed produce exactly one winner.</p></article>
          <article className="bento-tile tile-wide"><strong>100</strong><h3>Always adds up</h3><p>Five factors, always summing exactly to the score. Guests get a labelled neutral midpoint on the personal factors — never a pretend personal score.</p></article>
        </div>
      </section>

      <section className="pipeline-strip" aria-label="Booking pipeline">
        <h2 className="section-title">Booked → proofed → on press → completed</h2>
        <p className="muted">Members get proofed; the owning printmaker puts the booking on press and marks it completed. Advance by button or swipe on your booking cards — the API enforces who may take each step, and cancelling restores the press bed.</p>
        <p><Link to="/sessions" className="btn">Find your press bed</Link></p>
      </section>
    </main>
  );
}
