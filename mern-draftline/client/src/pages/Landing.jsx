import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { disciplineLabel, fmtDate, fmtTime, inr, sessionsApi } from '../api.js';
import SessionCard from '../components/SessionCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 45 MIXUP: B5 asymmetric 12-column editorial hero with B12 magazine
// overlapping blocks on the same page. D9 multi-layer parallax moves the
// blueprint grid, plan lines and red dimension rule at different rates;
// D16 hold-to-confirm pins the sheet (and confirms bookings in the modal).
export default function Landing() {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [pinned, setPinned] = useState(false);
  const [hold, setHold] = useState(0);
  const raf = useRef(null);
  const heroRef = useRef(null);

  useEffect(() => {
    sessionsApi.list({ sort: 'score' })
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const node = heroRef.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    function onScroll() {
      const y = Math.min(600, window.scrollY || 0);
      node.style.setProperty('--par-a', `${y * 0.06}px`);
      node.style.setProperty('--par-b', `${y * -0.1}px`);
      node.style.setProperty('--par-c', `${y * 0.16}px`);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function startHold() {
    if (pinned) { setPinned(false); setHold(0); return; }
    const t0 = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / 800);
      setHold(p);
      if (p >= 1) { setPinned(true); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }
  function endHold() {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (!pinned) setHold(0);
  }

  const top = sessions && sessions[0];
  const seatsOpen = (sessions || []).reduce((s, x) => s + x.seatsLeft, 0);

  return (
    <main id="main" className="wrap page landing" tabIndex={-1}>
      <section className="hero" ref={heroRef} aria-label="Draftline introduction">
        <div className="hero-grid-lines" aria-hidden="true" />
        <svg className="hero-plan" viewBox="0 0 600 420" aria-hidden="true" focusable="false">
          <rect x="40" y="40" width="360" height="280" />
          <rect x="40" y="40" width="150" height="280" />
          <rect x="190" y="40" width="210" height="130" />
          <circle cx="295" cy="245" r="52" />
          <path d="M400 320 L560 320 L560 120 L470 120" />
          <path d="M40 360 H560" className="plan-dim" />
          <path d="M40 348 v24 M560 348 v24" className="plan-dim" />
        </svg>
        <div className="hero-copy">
          <p className="eyebrow mono">Sheet A-101 · Drawing reviews · {sessions ? `${sessions.length} sessions / ${seatsOpen} seats open` : 'loading the sheet…'}</p>
          <h1>Draw it.<br />Pin it.<br /><span className="red">Get it critiqued.</span></h1>
          <p className="hero-lede">
            Draftline books seats at architecture drawing reviews — housing crits,
            civic sections, interior details — each scored transparently against
            your discipline, the drawing-detail window and your comfort length.
          </p>
          <div className="hero-actions">
            <Link to="/sessions" className="btn">Browse sessions</Link>
            <button
              type="button"
              className="btn btn-hold"
              aria-pressed={pinned}
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) startHold(); }}
              onKeyUp={endHold}
            >
              <span className="hold-fill" style={{ width: `${(pinned ? 1 : hold) * 100}%` }} aria-hidden="true" />
              <span>{pinned ? 'Sheet pinned — tap to unpin' : 'Hold to pin the sheet'}</span>
            </button>
          </div>
          <p className="muted mono hold-note">{pinned ? 'Pinned: top fit and its five factors are shown on the sheet.' : 'Press and hold for 0.8 seconds — the same hold confirms a booking.'}</p>
        </div>
        <aside className={`sheet-block ${pinned ? 'pinned' : ''}`} aria-label="Top fitting session">
          <p className="mono sheet-tag">TITLE BLOCK · TOP FIT</p>
          {top ? (
            <>
              <h2>{top.title}</h2>
              <p className="muted">{top.location} · {fmtDate(top.startsAt)} {fmtTime(top.startsAt)}</p>
              <p className="mono">{disciplineLabel(top.discipline)} · detail index {top.detailIndex} · {top.seatsLeft}/{top.seatsTotal} seats · {inr(top.priceInr)}</p>
              <div className="dim-rule" role="img" aria-label={`Detail index ${top.detailIndex} of 100, drawn as a dimension line`}>
                <span style={{ width: `${top.detailIndex}%` }} />
                <em>{top.detailIndex}</em>
              </div>
              {pinned && <ScoreGauge score={top.score} factors={top.factors} showFactors size="lg" />}
              {!pinned && <ScoreGauge score={top.score} size="md" />}
              <p><Link to={`/sessions/${top._id}`}>Open this session</Link></p>
            </>
          ) : <p className="muted mono">{error || 'READING THE DRAWING BOARD…'}</p>}
        </aside>
        <div className="hero-stamp mono" aria-hidden="true">REV 45<br />18 DEC 2026</div>
      </section>

      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <section className="magazine" aria-label="Featured sessions">
        <h2 className="section-title">On the board now</h2>
        <div className="magazine-row">
          {(sessions || []).slice(0, 3).map((s, i) => (
            <article key={s._id} className={`mag-card mag-${i}`}>
              <p className="eyebrow mono">{String(i + 1).padStart(2, '0')} · {disciplineLabel(s.discipline)}</p>
              <h3><Link to={`/sessions/${s._id}`}>{s.title}</Link></h3>
              <p className="muted">{s.location}</p>
              <p className="mono">fit {s.score}/100 · {s.seatsLeft} seats · {inr(s.priceInr)}</p>
            </article>
          ))}
          {!sessions && <p className="muted mono">READING THE DRAWING BOARD…</p>}
        </div>
      </section>

      <section className="score-strip" aria-label="How the Draft Fit Score works">
        <h2 className="section-title">The Draft Fit Score, in the open</h2>
        <ol className="factor-strip">
          <li><strong>30</strong><span>Discipline affinity — your preferred discipline matches</span></li>
          <li><strong>25</strong><span>Drawing-detail window — detail index 70–90 is the sweet spot</span></li>
          <li><strong>20</strong><span>Session-length comfort — inside your comfort minutes</span></li>
          <li><strong>15</strong><span>Architect rating — from real reviews, recomputed live</span></li>
          <li><strong>10</strong><span>Seats still open — claimed atomically, one winner only</span></li>
        </ol>
        <p className="muted">Five factors, always summing exactly to the score. Guests get a labelled neutral midpoint on the personal factors — never a pretend personal score.</p>
      </section>

      <section aria-label="All sessions preview">
        <h2 className="section-title">Every session on the sheet</h2>
        <div className="card-grid">
          {(sessions || []).map((s) => <SessionCard key={s._id} session={s} />)}
        </div>
      </section>

      <section className="pipeline-strip" aria-label="Booking pipeline">
        <h2 className="section-title">Booked → briefed → in review → completed</h2>
        <p className="muted">Members get briefed; the owning architect starts and completes the review. Advance by button or swipe on your booking cards — the API enforces who may take each step, and cancelling restores the seat.</p>
        <p><Link to="/register" className="btn">Join Draftline</Link></p>
      </section>
    </main>
  );
}
