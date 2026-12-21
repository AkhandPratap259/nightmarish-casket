import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { genreLabel, fmtDate, fmtTime, inr, sessionsApi } from '../api.js';
import SessionCard from '../components/SessionCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 48 Design DNA: A19 Risograph print x A9 Bauhaus primaries,
// B4 sticky stacking cards + B11 timeline spine on the same page (MIXUP),
// C3 Syne + Manrope, D18 mouse-follow image trail, D4 scroll-pinned
// storytelling, E7 blur dissolve, F2 slow cinematic.
const STEPS = [
  { title: 'Pick your genre', body: 'Noir, documentary, animation or a restored classic. Your preferred genre is worth 30 of the 100 Screen Fit points — the maths is printed on every card, risograph-style.' },
  { title: 'Check the print', body: 'Every listing carries a print-condition index for the society print in the can. It scales to 25 points, so a worn print scores honestly lower than a near-pristine one.' },
  { title: 'Reserve the seat', body: 'Seats are claimed atomically on the server: two members racing for the last seat produce exactly one winner and one clean 409. Cancelling restores the seat.' }
];

export default function Landing() {
  const [sessions, setSessions] = useState([]);
  const [trail, setTrail] = useState([]);
  const [step, setStep] = useState(0);
  const heroRef = useRef(null);
  const pinRef = useRef(null);
  const lastTrail = useRef(0);

  useEffect(() => {
    sessionsApi.list({ sort: 'score' }).then((d) => setSessions(d.sessions || [])).catch(() => setSessions([]));
  }, []);

  // D18 mouse-follow image trail: little two-colour poster stamps paste
  // themselves along the pointer path inside the hero, then fade.
  function onHeroMove(e) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const now = Date.now();
    if (now - lastTrail.current < 90) return;
    lastTrail.current = now;
    const rect = heroRef.current.getBoundingClientRect();
    const stamp = {
      id: now + Math.random(),
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      rot: Math.round(Math.random() * 24 - 12),
      kind: ['circle', 'square', 'triangle'][Math.floor(Math.random() * 3)]
    };
    setTrail((t) => [...t.slice(-11), stamp]);
    setTimeout(() => setTrail((t) => t.filter((s) => s.id !== stamp.id)), 1400);
  }

  // D4 scroll-pinned storytelling: the pinned panel swaps its step as the
  // reader scrolls through the tall section.
  useEffect(() => {
    function onScroll() {
      const el = pinRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      setStep(Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length)));
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const featured = sessions.slice(0, 4);
  const top = sessions[0];
  const byStart = [...sessions].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="hero" ref={heroRef} onPointerMove={onHeroMove} aria-label="ReelRoom introduction">
        <div className="hero-shapes" aria-hidden="true">
          <span className="bau bau-circle" />
          <span className="bau bau-square" />
          <span className="bau bau-triangle" />
          <span className="bau bau-bar" />
        </div>
        {trail.map((s) => (
          <span key={s.id} className={`trail-stamp trail-${s.kind}`} aria-hidden="true"
            style={{ left: s.x, top: s.y, transform: `translate(-50%,-50%) rotate(${s.rot}deg)` }} />
        ))}
        <p className="eyebrow mono">Community film society · printed in two colours</p>
        <h1 className="hero-title">The print is in the can.<br />The seat is yours to claim.</h1>
        <p className="hero-lede">
          ReelRoom programmes noir nights, documentary mornings, animation after dark and restored
          classics — each scored with a transparent Screen Fit Score that shows its working:
          genre, print condition, runtime comfort, curator rating and seats open.
        </p>
        <div className="hero-actions">
          <Link to="/sessions" className="btn">Browse screenings</Link>
          <Link to="/register" className="btn btn-ghost">Join ReelRoom</Link>
        </div>
        <p className="muted">Move your pointer across this poster — the risograph stamps follow. Then scroll: the featured posters stack, and the week runs down a timeline spine.</p>
        {top && (
          <div className="hero-top panel">
            <div>
              <p className="eyebrow mono">Top fit right now · {genreLabel(top.genre)}</p>
              <h2>{top.title}</h2>
              <p className="muted">{top.location} · {fmtDate(top.startsAt)} {fmtTime(top.startsAt)} · {inr(top.priceInr)}</p>
            </div>
            <ScoreGauge score={top.score} factors={top.factors} showFactors size="lg" />
          </div>
        )}
      </section>

      <section aria-label="Featured screenings" className="stack-section">
        <h2 className="section-title">Featured posters, stacking</h2>
        <p className="muted">The four best-fitting screenings as sticky stacking cards — each poster slides over the last, misregistered shadows and all.</p>
        <div className="stack-wrap">
          {featured.map((s, i) => (
            <div key={s._id} className={`stack-card stack-${i}`} style={{ top: `${84 + i * 18}px` }}>
              <SessionCard session={s} />
            </div>
          ))}
          {featured.length === 0 && <p className="muted mono">THREADING THE PROJECTOR…</p>}
        </div>
      </section>

      <section aria-label="This week on the timeline" className="spine-section">
        <h2 className="section-title">The week, down the spine</h2>
        <p className="muted">The same programme on a timeline spine, in start-time order — the second layout family on this MIXUP page.</p>
        <ol className="spine">
          {byStart.map((s) => (
            <li key={s._id} className="spine-node">
              <span className="spine-dot" aria-hidden="true" />
              <p className="mono muted">{fmtDate(s.startsAt)} · {fmtTime(s.startsAt)}</p>
              <h3><Link to={`/sessions/${s._id}`}>{s.title}</Link></h3>
              <p className="muted">{genreLabel(s.genre)} · {s.location} · {s.seatsLeft} of {s.seatsTotal} seats open · fit {s.score}/100</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="pin-section" ref={pinRef} aria-label="How ReelRoom works">
        <div className="pin-panel" data-step={step}>
          <p className="eyebrow mono">How it works · step {step + 1} of {STEPS.length}</p>
          <h2 className="section-title">{STEPS[step].title}</h2>
          <p className="pin-body">{STEPS[step].body}</p>
          <div className="pin-dots" aria-hidden="true">
            {STEPS.map((s, i) => <span key={s.title} className={i === step ? 'pin-dot active' : 'pin-dot'} />)}
          </div>
        </div>
      </section>

      <section aria-label="Screen Fit Score explained">
        <h2 className="section-title">A score that shows its working</h2>
        <div className="score-tiles">
          <article className="score-tile tile-red"><strong>30</strong><h3>Genre affinity</h3><p>Your preferred genre, or a labelled neutral 15 for guests. No pretend personal scores.</p></article>
          <article className="score-tile tile-blue"><strong>25</strong><h3>Print condition</h3><p>The print-condition index of the society print, scaled linearly. Worn prints score lower, honestly.</p></article>
          <article className="score-tile tile-yellow"><strong>20</strong><h3>Runtime comfort</h3><p>Inside your comfortable runtime earns the full 20; longer films taper by ratio.</p></article>
          <article className="score-tile tile-ink"><strong>15</strong><h3>Curator rating</h3><p>From real reviews on this site. A new curator starts neutral, not punished.</p></article>
          <article className="score-tile tile-red"><strong>10</strong><h3>Seats open</h3><p>The share of seats still open, so a nearly full hall reads as nearly full.</p></article>
        </div>
      </section>

      <section aria-label="Booking pipeline">
        <h2 className="section-title">Reserved → checked in → screening → completed</h2>
        <p className="muted">Members check in; the owning curator starts the screening and marks it completed. Advance by button or swipe on your booking cards — the API enforces who may take each step, and cancelling restores the seat.</p>
        <p><Link to="/sessions" className="btn">Find your screening</Link></p>
      </section>
    </main>
  );
}
