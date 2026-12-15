import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { departuresApi, fmtDate, fmtTime, inr } from '../api.js';
import { useAuth } from '../App.jsx';
import DepartureCard from '../components/DepartureCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';
import SignalCanvas from '../components/SignalCanvas.jsx';

// B9 story mode (full-screen slides) MIXUP with B13 collage: tilted
// timetable clippings overlap the hero slide. A4 terminal noir carries the
// signal canvas; A14 newsprint tabloid carries the clippings and headlines.
const SLIDES = ['Signal', 'Score', 'Ledger', 'Departures'];

export default function Landing() {
  const { user } = useAuth();
  const [departures, setDepartures] = useState([]);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [active, setActive] = useState(0);
  const slideRefs = useRef([]);

  useEffect(() => {
    let live = true;
    departuresApi.list({ sort: 'score' })
      .then((d) => { if (live) { setDepartures(d.departures); setState('ready'); } })
      .catch((e) => { if (live) { setError(e.message); setState('error'); } });
    return () => { live = false; };
  }, [user]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) setActive(Number(en.target.dataset.slide)); }),
      { threshold: 0.45 }
    );
    slideRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [state]);

  const top = departures[0];
  const ledger = useMemo(() => ({
    count: departures.length,
    berths: departures.reduce((s, d) => s + d.berthsLeft, 0),
    avg: departures.length ? Math.round(departures.reduce((s, d) => s + d.score, 0) / departures.length) : 0,
    cheapest: departures.length ? Math.min(...departures.map((d) => d.priceInr)) : 0
  }), [departures]);

  const goTo = (i) => slideRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <main id="main" className="story" tabIndex={-1}>
      <nav className="story-dots" aria-label="Story slides">
        {SLIDES.map((label, i) => (
          <button key={label} type="button" className={i === active ? 'dot active' : 'dot'}
            aria-label={`Go to slide ${i + 1}: ${label}`} aria-current={i === active ? 'true' : undefined}
            onClick={() => goTo(i)}>{i + 1}</button>
        ))}
      </nav>

      {/* Slide 1 — hero: generative canvas + tilted collage clippings */}
      <section className="slide slide-hero" data-slide="0" ref={(el) => { slideRefs.current[0] = el; }}>
        <div className="wrap">
          <p className="kicker mono">NIGHTLINE TERMINAL · OVERNIGHT BERTH BOOKING · DEMO DATA</p>
          <h1 className="disp-headline">Sleep through the<br />distance, honestly scored.</h1>
          <p className="lede">
            Every overnight departure carries a transparent Berth Fit Score — your berth,
            your departure window, your journey-length comfort, the conductor and the berths
            still open. The factors always sum to the score. No hidden ranking.
          </p>
          <div className="hero-actions">
            <Link to="/departures" className="btn">Browse departures</Link>
            {!user && <Link to="/register" className="btn btn-ghost">Join Nightline</Link>}
          </div>
          {state === 'loading' && <p className="muted mono" role="status">TUNING THE SIGNAL…</p>}
          {state === 'error' && <p className="error-box" role="alert">Could not load departures: {error}</p>}
          {state === 'ready' && (
            <div className="hero-stage">
              <SignalCanvas departures={departures} height={218} />
              <div className="collage" aria-hidden="true">
                {departures.slice(0, 3).map((d, i) => (
                  <article key={d._id} className={`clipping clip-${i}`}>
                    <p className="clip-head">{d.fromCity} → {d.toCity}</p>
                    <p className="mono">{d.trainName} · {d.coachType}</p>
                    <p className="mono">DEP {fmtTime(d.departsAt)} · {fmtDate(d.departsAt)}</p>
                    <p className="clip-score">FIT {d.score}/100 · {d.berthsLeft} BERTHS</p>
                  </article>
                ))}
              </div>
            </div>
          )}
          <button type="button" className="btn btn-ghost btn-small slide-next" onClick={() => goTo(1)}>
            Next: how the score works
          </button>
        </div>
      </section>

      {/* Slide 2 — the score, with the live top fit */}
      <section className="slide" data-slide="1" ref={(el) => { slideRefs.current[1] = el; }}>
        <div className="wrap">
          <p className="kicker mono">SLIDE 02 · THE BERTH FIT SCORE</p>
          <h2 className="slide-title">Five factors. One number.<br />All of the maths, shown.</h2>
          <div className="score-grid">
            <ol className="factor-explainer">
              <li><strong>Berth preference match — 30.</strong> Your preferred berth (lower, side lower…) against what the coach actually offers.</li>
              <li><strong>Departure-window comfort — 25.</strong> Evening or late-night, your call, against the real departure hour.</li>
              <li><strong>Journey-length comfort — 20.</strong> Duration against your comfort minutes, scaled honestly past it.</li>
              <li><strong>Conductor rating — 15.</strong> Recomputed from real reviews across every departure they run.</li>
              <li><strong>Berths still open — 10.</strong> The live chart, not a marketing claim.</li>
            </ol>
            {state === 'ready' && top ? (
              <article className="top-fit paper">
                <p className="eyebrow mono">TOP FIT RIGHT NOW{user ? ` FOR ${user.name.toUpperCase()}` : ' (GUEST SCORE)'}</p>
                <h3 className="top-title"><Link to={`/departures/${top._id}`}>{top.title}</Link></h3>
                <p className="route-line">{top.fromCity} → {top.toCity} · {top.coachType} · {inr(top.priceInr)}</p>
                <ScoreGauge score={top.score} factors={top.factors} showFactors size="lg" />
                {!user && <p className="muted">Guests get a labelled neutral midpoint on the personal factors — sign in for your own score.</p>}
              </article>
            ) : (
              <p className="muted">{state === 'loading' ? 'Loading the top fit…' : 'No departures to score yet.'}</p>
            )}
          </div>
          <button type="button" className="btn btn-ghost btn-small slide-next" onClick={() => goTo(2)}>
            Next: the ledger
          </button>
        </div>
      </section>

      {/* Slide 3 — live ledger + how booking works */}
      <section className="slide" data-slide="2" ref={(el) => { slideRefs.current[2] = el; }}>
        <div className="wrap">
          <p className="kicker mono">SLIDE 03 · THE LEDGER</p>
          <h2 className="slide-title">Tonight, by the numbers.</h2>
          {state === 'ready' ? (
            <ul className="stat-list ledger">
              <li><strong>{ledger.count}</strong><span>departures on the board</span></li>
              <li><strong>{ledger.berths}</strong><span>berths still open</span></li>
              <li><strong>{ledger.avg}/100</strong><span>average Berth Fit Score{user ? '' : ' (guest)'}</span></li>
              <li><strong>{inr(ledger.cheapest)}</strong><span>cheapest berth tonight</span></li>
            </ul>
          ) : (
            <p className="muted">{state === 'loading' ? 'Counting berths…' : 'Ledger unavailable right now.'}</p>
          )}
          <ol className="steps">
            <li><strong>Pick a berth.</strong> Filter by route, coach and price; the score explains itself.</li>
            <li><strong>Book atomically.</strong> Two people racing for the last berth: exactly one wins, the other gets an honest 409.</li>
            <li><strong>Check in, board, arrive.</strong> You check in; the conductor boards you and marks arrival.</li>
            <li><strong>Review the conductor.</strong> Only after a booking — and the rating recomputes across all their departures.</li>
          </ol>
          <button type="button" className="btn btn-ghost btn-small slide-next" onClick={() => goTo(3)}>
            Next: departures preview
          </button>
        </div>
      </section>

      {/* Slide 4 — preview clippings */}
      <section className="slide" data-slide="3" ref={(el) => { slideRefs.current[3] = el; }}>
        <div className="wrap">
          <p className="kicker mono">SLIDE 04 · OFF THE PRESS</p>
          <h2 className="slide-title">Fresh off the timetable.</h2>
          {state === 'ready' && departures.length > 0 ? (
            <div className="card-grid preview-grid">
              {departures.slice(0, 4).map((d) => <DepartureCard key={d._id} departure={d} />)}
            </div>
          ) : (
            <p className="muted">{state === 'loading' ? 'Printing the timetable…' : 'No departures on the board.'}</p>
          )}
          <p className="hero-actions">
            <Link to="/departures" className="btn">See all departures</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
