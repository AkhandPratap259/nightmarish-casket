import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { genreLabel, fmtDate, fmtTime, inr, sessionsApi } from '../api.js';
import SessionCard from '../components/SessionCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

// Day 47: A15 Memphis pop + A2 neo-brutalist (thick borders, hard offset
// shadows, squiggles and confetti shapes); B2 split screen with one sticky
// half, B9 story-mode slides as the accent layout; D10 gooey SVG blobs
// that follow the pointer over the hero, D12 scroll-velocity marquee of
// live tables; E4 cross-zoom route transition (App), F1 snappy spring.
export default function Landing() {
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  const [slide, setSlide] = useState(0);
  const heroRef = useRef(null);
  const marqueeRef = useRef(null);

  useEffect(() => {
    sessionsApi.list({ sort: 'score' })
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e.message));
  }, []);

  // D12: the marquee speeds up with scroll velocity and eases back.
  useEffect(() => {
    let lastY = window.scrollY; let velocity = 1; let raf;
    const onScroll = () => {
      const dy = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      velocity = Math.min(6, 1 + dy / 18);
    };
    const tick = () => {
      velocity += (1 - velocity) * 0.04;
      if (marqueeRef.current) marqueeRef.current.style.setProperty('--marquee-speed', velocity.toFixed(2));
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const seatsOpen = (sessions || []).reduce((s, x) => s + x.seatsLeft, 0);
  const top = sessions && sessions[0];
  const story = (sessions || []).slice(0, 3);
  const marqueeItems = (sessions || []).map((s) => `${genreLabel(s.genre)} · ${s.title} · ${s.seatsLeft} seats`);

  function onGooMove(e) {
    const el = heroRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--goo-x', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--goo-y', `${((e.clientY - r.top) / r.height) * 100}%`);
  }

  return (
    <main id="main" className="wrap page landing" tabIndex={-1}>
      <section className="split-hero" ref={heroRef} onPointerMove={onGooMove} aria-label="MeepleHouse introduction">
        <svg className="goo-defs" aria-hidden="true"><defs>
          <filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
            <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" /></filter>
        </defs></svg>
        <div className="goo-field" aria-hidden="true">
          <span className="goo-blob blob-a" /><span className="goo-blob blob-b" />
          <span className="goo-blob blob-c" /><span className="goo-blob blob-pointer" />
        </div>
        <div className="split-sticky">
          <p className="eyebrow">Board-game café · {sessions ? `${sessions.length} tables / ${seatsOpen} seats open` : 'shuffling the deck…'}</p>
          <h1>Roll in.<br />Sit down.<br /><span className="pop">Play the table.</span></h1>
          <p className="hero-lede">
            MeepleHouse books seats at board-game café tables — engine-building
            strategy nights, party-game chaos hours, cooperative campaigns,
            deduction clinics — each scored transparently against your genre,
            the complexity window and your comfort length.
          </p>
          <div className="hero-actions">
            <Link to="/sessions" className="btn">Browse tables</Link>
            <Link to="/register" className="btn btn-ghost">Join MeepleHouse</Link>
          </div>
          <p className="muted">Move your pointer — the gooey meeples merge and follow. Scroll fast and watch the marquee hurry.</p>
          {top && (
            <div className="top-table">
              <ScoreGauge score={top.score} size="lg" />
              <div>
                <p className="eyebrow">Top table right now</p>
                <p className="top-table-title"><Link to={`/sessions/${top._id}`}>{top.title}</Link></p>
                <p className="muted">{fmtDate(top.startsAt)} · {fmtTime(top.startsAt)} · {top.seatsLeft}/{top.seatsTotal} seats · {inr(top.priceInr)}</p>
              </div>
            </div>
          )}
        </div>
        <div className="split-scroll" aria-label="Featured tables">
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          {!sessions && !error && <p className="muted">Dealing the tables…</p>}
          {(sessions || []).slice(0, 4).map((s, i) => (
            <div key={s._id} className={`split-card tilt-${i % 2 ? 'r' : 'l'}`}><SessionCard session={s} /></div>
          ))}
        </div>
      </section>

      <div className="marquee" ref={marqueeRef} aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <span key={copy} className="marquee-run">
              {(marqueeItems.length ? marqueeItems : ['Strategy · Party · Cooperative · Deduction']).map((t) => <span key={`${copy}-${t}`} className="marquee-item">{t} ✦ </span>)}
            </span>
          ))}
        </div>
      </div>

      <section className="story" aria-label="How a game night runs">
        <h2 className="section-title">One night, three slides</h2>
        {story.length > 0 && (
          <div className="story-slide" key={story[slide]._id}>
            <p className="eyebrow">Slide {slide + 1} of {story.length} · {genreLabel(story[slide].genre)} · {story[slide].difficulty}</p>
            <h3>{story[slide].title}</h3>
            <p>{story[slide].description}</p>
            <p className="muted">{story[slide].location} · complexity {story[slide].complexityIndex} · {story[slide].seatsLeft} seats open · Table Fit {story[slide].score}/100</p>
            <div className="story-controls">
              <button type="button" className="btn btn-ghost btn-small" onClick={() => setSlide((slide + story.length - 1) % story.length)}>Previous slide</button>
              <span className="story-dots" role="tablist" aria-label="Story slides">
                {story.map((s, i) => (
                  <button key={s._id} type="button" role="tab" aria-selected={i === slide} aria-label={`Slide ${i + 1}: ${s.title}`}
                    className={`story-dot ${i === slide ? 'on' : ''}`} onClick={() => setSlide(i)} />
                ))}
              </span>
              <button type="button" className="btn btn-small" onClick={() => setSlide((slide + 1) % story.length)}>Next slide</button>
            </div>
          </div>
        )}
      </section>

      <section className="score-strip" aria-label="How the Table Fit Score works">
        <h2 className="section-title">The Table Fit Score, in the open</h2>
        <div className="score-tiles">
          <article className="score-tile tile-pink"><strong>30</strong><h3>Genre affinity</h3><p>Your preferred genre matches the table — strategy people get strategy points.</p></article>
          <article className="score-tile tile-teal"><strong>25</strong><h3>Complexity window</h3><p>Complexity index 35–65 is the sweet spot: meaty, but teachable in one sitting.</p></article>
          <article className="score-tile tile-yellow"><strong>20</strong><h3>Length comfort</h3><p>Inside your comfort length scores full; a marathon past it scores less, honestly.</p></article>
          <article className="score-tile tile-blue"><strong>15</strong><h3>Host rating</h3><p>From real reviews on this site. A new host starts neutral, not punished.</p></article>
          <article className="score-tile"><strong>10</strong><h3>Seats open</h3><p>Claimed atomically — two members racing for the last seat produce exactly one winner.</p></article>
        </div>
      </section>

      <section className="pipeline-strip" aria-label="Booking pipeline">
        <h2 className="section-title">Booked → seated → playing → completed</h2>
        <p className="muted">Members get seated; the owning host starts the game and marks it completed. Advance by button or swipe on your booking cards — the API enforces who may take each step, and cancelling restores the seat.</p>
        <p><Link to="/sessions" className="btn">Find your seat</Link></p>
      </section>
    </main>
  );
}
