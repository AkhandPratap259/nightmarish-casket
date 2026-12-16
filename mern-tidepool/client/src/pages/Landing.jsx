import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, fmtTime, habitatLabel, inr, walksApi } from '../api.js';
import WalkCard from '../components/WalkCard.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

const HEADLINE = 'Walk the shore the tide just left.';
const SCRAMBLE_CHARS = '✦~≈○◦·/\\|<>';

// D6 text scramble: the headline resolves out of sea-glyph noise on load.
// The real text is the h1's aria-label; the scrambling glyphs are
// aria-hidden, and reduced motion shows the final text immediately.
function useScramble(text) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(text); return undefined; }
    let frame = 0;
    const total = 26;
    const timer = setInterval(() => {
      frame += 1;
      const settled = Math.floor((frame / total) * text.length);
      setShown(text.split('').map((ch, i) => {
        if (i < settled || ch === ' ') return ch;
        return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }).join(''));
      if (frame >= total) { setShown(text); clearInterval(timer); }
    }, 45);
    return () => clearInterval(timer);
  }, [text]);
  return shown;
}

export default function Landing() {
  const [walks, setWalks] = useState(null);
  const [error, setError] = useState('');
  const [markerTop, setMarkerTop] = useState(0);
  const timelineRef = useRef(null);
  const headline = useScramble(HEADLINE);

  useEffect(() => {
    walksApi.list({ sort: 'score' })
      .then((d) => setWalks(d.walks))
      .catch((e) => setError(e.message));
  }, []);

  // Signature moment: a chrome bubble "tide marker" travels the timeline
  // spine as you scroll through it.
  useEffect(() => {
    function onScroll() {
      const el = timelineRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.55 - rect.top) / Math.max(1, rect.height)));
      setMarkerTop(progress * 100);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [walks]);

  const top = walks && walks.length ? walks[0] : null;
  const byStart = walks ? [...walks].sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt)) : [];
  const spotsOpen = walks ? walks.reduce((s, w) => s + w.spotsLeft, 0) : 0;
  const avgScore = walks && walks.length ? Math.round(walks.reduce((s, w) => s + w.score, 0) / walks.length) : 0;
  const cheapest = walks && walks.length ? Math.min(...walks.map((w) => w.priceInr)) : 0;

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="hero glass">
        <span className="chrome-bubble bubble-hero-a" aria-hidden="true" />
        <span className="chrome-bubble bubble-hero-b" aria-hidden="true" />
        <span className="sparkle sparkle-hero" aria-hidden="true" />
        <p className="eyebrow mono">Coastal tide-pool safaris · demo data</p>
        <h1 className="scramble-headline" aria-label={HEADLINE}>
          <span aria-hidden="true">{headline}</span>
        </h1>
        <p className="lede">
          Guided rockpool, mangrove, estuary and reef-flat walks, each scored 0–100 against
          your preferred habitat, the tide height, and how long you like to wade. Every point
          of the Tide Fit Score is shown — no hidden maths.
        </p>
        <p className="hero-cta">
          <Link to="/walks" className="btn">Browse walks</Link>
          <Link to="/register" className="btn btn-ghost">Join Tidepool</Link>
        </p>
        {error && <p className="notice notice-error" role="alert">Could not load walks: {error}</p>}
        {!walks && !error && <p className="muted mono">READING THE TIDE TABLE…</p>}
        {walks && (
          <ul className="ledger" aria-label="Live walk totals">
            <li><strong>{walks.length}</strong> walks listed</li>
            <li><strong>{spotsOpen}</strong> spots open</li>
            <li><strong>{avgScore}/100</strong> average fit (guest score)</li>
            <li><strong>{inr(cheapest)}</strong> cheapest walk</li>
          </ul>
        )}
      </section>

      {walks && walks.length === 0 && (
        <section className="glass panel empty-state">
          <h2>No walks on the shore right now</h2>
          <p className="muted">The tide table is empty. Guides can publish the first walk from the walks page.</p>
        </section>
      )}

      {byStart.length > 0 && (
        <section className="timeline-section" aria-label="Upcoming walks on the tide timeline">
          <h2>The tide timeline</h2>
          <p className="muted">
            Walks in start order along the spine. Each node&apos;s bubble sits on a 0–2.5 m tide
            track at that walk&apos;s real (demo) tide height — the track scale is schematic,
            the labelled heights are the data. Low bubbles mean exposed pools.
          </p>
          <div className="timeline" ref={timelineRef}>
            <div className="timeline-spine" aria-hidden="true">
              <span className="tide-marker chrome-bubble" style={{ top: `${markerTop}%` }} />
            </div>
            {byStart.map((w, i) => (
              <article key={w._id} className={`timeline-node glass ${i % 2 ? 'node-right' : 'node-left'}`}>
                <span className="node-dot chrome-bubble" aria-hidden="true" />
                <p className="eyebrow mono">{fmtDate(w.startsAt)} · {fmtTime(w.startsAt)} · {habitatLabel(w.habitat)}</p>
                <h3><Link to={`/walks/${w._id}`}>{w.title}</Link></h3>
                <p className="muted">{w.location} · {w.spotsLeft} of {w.spotsTotal} spots left · {inr(w.priceInr)}</p>
                <div className="tide-track" role="img" aria-label={`Tide height ${w.tideHeightM} metres on a 0 to 2.5 metre scale`}>
                  <span className="tide-track-fill" style={{ width: `${Math.min(100, (w.tideHeightM / 2.5) * 100)}%` }} />
                  <span className="tide-bubble chrome-bubble" style={{ left: `${Math.min(100, (w.tideHeightM / 2.5) * 100)}%` }} />
                </div>
                <p className="mono muted">tide {w.tideHeightM} m · fit {w.score}/100</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {top && (
        <section className="top-fit glass panel" aria-label="Top fit walk">
          <div>
            <p className="eyebrow mono">Top fit right now (guest score)</p>
            <h2 className="top-title"><Link to={`/walks/${top._id}`}>{top.title}</Link></h2>
            <p className="muted">{top.location} · {habitatLabel(top.habitat)} · tide {top.tideHeightM} m · {inr(top.priceInr)}</p>
            <p>{top.description}</p>
          </div>
          <ScoreGauge score={top.score} factors={top.factors} showFactors size="lg" />
        </section>
      )}

      {walks && walks.length > 0 && (
        <section aria-label="Preview walks">
          <h2>From the shore</h2>
          <div className="preview-grid">
            {walks.slice(0, 4).map((w) => <WalkCard key={w._id} walk={w} />)}
          </div>
        </section>
      )}

      <section aria-label="How Tidepool works">
        <h2>How it works</h2>
        <ol className="steps">
          <li><strong>Pick a habitat.</strong> Tell Tidepool your preferred habitat and comfortable walk length; scores personalise instantly.</li>
          <li><strong>Read the tide.</strong> Low tide exposes the pools — the tide-window factor says plainly whether a walk is timed for it.</li>
          <li><strong>Claim a spot.</strong> Booking is atomic: two people racing for the last spot cannot both win.</li>
          <li><strong>Wade, then review.</strong> Check in, wade with your guide, and review afterwards — guide ratings recompute from real reviews.</li>
        </ol>
      </section>
    </main>
  );
}
