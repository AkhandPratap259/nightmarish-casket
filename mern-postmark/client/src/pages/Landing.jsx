import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { exchangesApi, fmtDate, inr } from '../api.js';
import ScoreGauge from '../components/ScoreGauge.jsx';
import StampTrail from '../components/StampTrail.jsx';

const STEPS = [
  { n: '01', title: 'Claim a slot', text: 'Hosts open themed exchanges with a fixed number of slots. Claiming is atomic — if two members reach for the last slot, exactly one gets it.' },
  { n: '02', title: 'Write by hand', text: 'Draw it, photograph it, or write it plain. The prompt is the host’s; the hand is yours. Mark it written when the ink dries.' },
  { n: '03', title: 'Post it', text: 'Drop it in a real postbox and mark it posted. The pipeline moves in mechanical steps, visible to host and sender alike.' },
  { n: '04', title: 'Seal of delivery', text: 'The host confirms arrival, the card earns its vermilion seal, and a review lifts the host’s rating for the next round.' }
];

export default function Landing() {
  const [exchanges, setExchanges] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);
  const heroRef = useRef(null);
  const pinRef = useRef(null);
  const [pinStep, setPinStep] = useState(0);

  useEffect(() => {
    exchangesApi.list({ sort: 'score' })
      .then((d) => setExchanges(d.exchanges))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // D4 scroll-pinned storytelling: the pinned card swaps as the section scrolls.
  useEffect(() => {
    function onScroll() {
      const node = pinRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const total = node.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      setPinStep(Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length)));
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const top = exchanges[0];
  const openSlots = exchanges.reduce((s, e) => s + e.slotsLeft, 0);
  const cheapest = exchanges.length ? Math.min(...exchanges.map((e) => e.postageInr)) : 0;
  const avg = exchanges.length ? Math.round(exchanges.reduce((s, e) => s + e.score, 0) / exchanges.length) : 0;

  return (
    <main id="main" tabIndex={-1}>
      <section className="split-hero" ref={heroRef}>
        <StampTrail hostRef={heroRef} />
        <div className="split-sticky">
          <p className="kicker">A postcard &amp; letter exchange club</p>
          <h1>Paper travels slower, <em>and means more.</em></h1>
          <p className="lede">Hosts open themed exchanges — old-city gates, station nameboards, rivers at first light. You claim a slot, write by hand, and post something real.</p>
          <div className="hero-actions">
            <Link className="btn" to="/exchanges">Browse exchanges</Link>
            <Link className="btn btn-ghost" to="/register">Join the club</Link>
          </div>
          <p className="hero-hint">Move your pointer across this page — stamps follow.</p>
          <span className="hero-seal" aria-hidden="true">手紙</span>
        </div>
        <div className="split-scroll">
          {loading && <p className="muted" role="status">Sorting the postbag…</p>}
          {error && <p className="alert" role="alert">{error}</p>}
          {!loading && !error && (
            <>
              <dl className="stat-strip">
                <div><dt>Open exchanges</dt><dd>{exchanges.length}</dd></div>
                <div><dt>Slots left</dt><dd>{openSlots}</dd></div>
                <div><dt>Average match</dt><dd>{avg}/100</dd></div>
                <div><dt>Cheapest postage</dt><dd>{inr(cheapest)}</dd></div>
              </dl>
              {top && (
                <article className="paper-card top-card">
                  <span className="tape" aria-hidden="true" />
                  <p className="card-kicker">Best match right now</p>
                  <h2>{top.title}</h2>
                  <p>{top.description}</p>
                  <ScoreGauge score={top.score} factors={top.factors} showFactors />
                  <p className="card-meta">{top.theme} · {top.region} · {top.language} · {top.slotsLeft} slots · closes {fmtDate(top.closesAt)}</p>
                  <Link className="btn btn-small" to={`/exchanges/${top.id}`}>See this exchange</Link>
                </article>
              )}
              <div className="preview-stack">
                {exchanges.slice(1, 5).map((ex, i) => (
                  <article key={ex.id} className={`paper-card preview-card tilt-${i % 3}`}>
                    <p className="card-kicker">{ex.theme}</p>
                    <h3><Link to={`/exchanges/${ex.id}`}>{ex.title}</Link></h3>
                    <p className="card-meta">{ex.region} · {ex.language} · {ex.slotsLeft}/{ex.slotsTotal} slots · {inr(ex.postageInr)}</p>
                    <p className="score-chip">Match {ex.score}/100</p>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="pinned-story" ref={pinRef} aria-label="How Postmark works">
        <div className="pinned-inner">
          <p className="kicker">How a card travels</p>
          <div className="pinned-card paper-card" key={pinStep}>
            <span className="pinned-num">{STEPS[pinStep].n}</span>
            <h2>{STEPS[pinStep].title}</h2>
            <p>{STEPS[pinStep].text}</p>
            <div className="pinned-dots" aria-hidden="true">
              {STEPS.map((s, i) => <span key={s.n} className={i === pinStep ? 'on' : ''} />)}
            </div>
          </div>
          <p className="muted">Keep scrolling — the card turns in steps.</p>
        </div>
      </section>

      <section className="story-slides wrap" aria-label="Why paper">
        <div className="story-slide paper-card" key={slide}>
          <p className="card-kicker">Slide {slide + 1} of 3</p>
          {slide === 0 && (<><h2>Scored in the open</h2><p>Every exchange carries a 0–100 match score built from five named factors — theme, language, region, host rating and slots left. The points always sum to the score. No hidden ranking.</p></>)}
          {slide === 1 && (<><h2>One slot, one winner</h2><p>Slot claims are a single atomic update on the server. Two members racing for the last slot cannot both win — the loser gets a clear 409, not a silent duplicate.</p></>)}
          {slide === 2 && (<><h2>A pipeline you can see</h2><p>Claimed, written, posted, delivered. Sender and host watch the same four steps, and cancelling a claim hands the slot back to the exchange.</p></>)}
          <div className="story-nav">
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setSlide((s) => (s + 2) % 3)}>Previous slide</button>
            <button type="button" className="btn btn-small" onClick={() => setSlide((s) => (s + 1) % 3)}>Next slide</button>
          </div>
        </div>
      </section>
    </main>
  );
}
