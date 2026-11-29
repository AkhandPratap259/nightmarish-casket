import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CompatibilityMap from '../components/CompatibilityMap.jsx';
import GroupChart from '../components/GroupChart.jsx';
import { api } from '../api.js';
import { hero, howItWorks, features, faq, SAMPLE_NOTE, GROUP_COLOURS } from '../data/content.js';

export default function Landing() {
  const [selectedGroup, setSelectedGroup] = useState('O-');
  const [summary, setSummary] = useState(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    api('/inventory/summary').then(setSummary).catch(() => {});
  }, []);

  // Multi-layer parallax: blobs, stars and bubbles move at different depths.
  function onPointerMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setParallax({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
  }

  const hue = GROUP_COLOURS[selectedGroup];
  return (
    <>
      <section className="hero" onPointerMove={onPointerMove} aria-labelledby="hero-title">
        <div className="aurora-blob b1" style={{ background: hue, opacity: 0.45, transform: `translate(${parallax.x * 30}px, ${parallax.y * 20}px)` }} />
        <div className="aurora-blob b2" style={{ transform: `translate(${parallax.x * -20}px, ${parallax.y * -14}px)` }} />
        <div className="aurora-blob b3" style={{ transform: `translate(${parallax.x * 14}px, ${parallax.y * 24}px)` }} />
        <span className="bubble" style={{ width: 64, height: 64, top: '12%', right: '18%' }} aria-hidden="true" />
        <span className="bubble" style={{ width: 34, height: 34, bottom: '16%', right: '32%', animationDelay: '-2s' }} aria-hidden="true" />
        <span className="star" style={{ top: '18%', right: '8%', fontSize: '1.6rem' }} aria-hidden="true">✦</span>
        <span className="star" style={{ bottom: '22%', right: '44%', fontSize: '1.2rem', animationDelay: '-1s' }} aria-hidden="true">✦</span>
        <div className="hero-inner">
          <div>
            <span className="eyebrow">{hero.eyebrow}</span>
            <h1 id="hero-title" style={{ marginTop: 16 }}>
              <span>{hero.titleA}</span>
              <span className="chrome-text">{hero.titleB}</span>
            </h1>
            <p className="hero-lead">{hero.lead}</p>
            <div className="hero-ctas">
              <Link className="btn btn-primary" to="/requests">{hero.primaryCta}</Link>
              <Link className="btn btn-ghost" to="/dashboard">{hero.secondaryCta}</Link>
            </div>
            <p style={{ marginTop: 16 }}><span className="sample-note">{SAMPLE_NOTE}</span></p>
          </div>
          <div className="panel">
            <h2 style={{ fontSize: '1.4rem' }}>Who can give to whom?</h2>
            <CompatibilityMap onSelect={setSelectedGroup} />
          </div>
        </div>
      </section>

      <section aria-labelledby="how-title" style={{ marginTop: 40 }}>
        <h2 id="how-title">How donation works</h2>
        <div className="timeline">
          {howItWorks.map((s) => (
            <div className="timeline-step" key={s.step}>
              <h3>{s.step}. {s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="features-title">
        <h2 id="features-title">What LifeDrop does</h2>
        <div className="bento">
          {features.map((f, i) => (
            <article key={f.title} className={`panel ${i === 0 ? 'span-3' : i === 1 ? 'span-3' : 'span-2'}`}>
              <h3 style={{ fontSize: '1.2rem' }}>{f.title}</h3>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bento" aria-labelledby="stock-title">
        <article className="panel span-4">
          <h2 id="stock-title" style={{ fontSize: '1.5rem' }}>Live blood stock — by group</h2>
          <p className="muted">Drawn from the real inventory API. Low-stock groups are flagged automatically.</p>
          {summary ? <GroupChart perGroup={summary.perGroup} /> : <p className="muted">Loading stock…</p>}
        </article>
        <article className="panel span-2">
          <h2 style={{ fontSize: '1.5rem' }}>Questions</h2>
          {faq.map((f) => (
            <details key={f.q} style={{ marginBottom: 10 }}>
              <summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 44 }}>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </article>
      </section>
    </>
  );
}
