import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toolsApi } from '../api.js';
import Scramble from '../components/Scramble.jsx';
// B12 magazine spread + B3 horizontal rail (MIXUP day): the hero is an
// oversized display headline overlapping a blueprint spec panel with a
// code-drawn dimension-line drill; featured tools run on a scroll-snap rail.
function DrillDrawing() {
  return (
    <svg className="drill-svg" viewBox="0 0 220 160" role="img" aria-label="Blueprint drawing of the cordless drill, 18 volt, with two batteries">
      <g fill="none" stroke="#35c4e8" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <line x1="22" y1="28" x2="190" y2="28" strokeWidth="1" />
        <line x1="22" y1="24" x2="22" y2="32" strokeWidth="1" />
        <line x1="190" y1="24" x2="190" y2="32" strokeWidth="1" />
        <rect x="30" y="45" width="95" height="32" rx="4" />
        <rect x="20" y="50" width="12" height="22" rx="2" />
        <path d="M66 77 L92 77 L86 126 L72 126 Z" />
        <rect x="64" y="124" width="30" height="12" />
        <path d="M125 50 L142 55 L142 66 L125 72 Z" />
        <line x1="142" y1="60" x2="192" y2="60" />
        <line x1="192" y1="60" x2="198" y2="60" strokeWidth="2.4" />
        <rect x="78" y="78" width="7" height="11" />
        <line x1="40" y1="52" x2="40" y2="70" strokeWidth="1" opacity=".5" />
        <line x1="48" y1="52" x2="48" y2="70" strokeWidth="1" opacity=".5" />
        <line x1="56" y1="52" x2="56" y2="70" strokeWidth="1" opacity=".5" />
        <line x1="64" y1="144" x2="94" y2="144" strokeWidth="1" />
        <line x1="64" y1="140" x2="64" y2="148" strokeWidth="1" />
        <line x1="94" y1="140" x2="94" y2="148" strokeWidth="1" />
      </g>
      <text x="106" y="20" textAnchor="middle" fill="#35c4e8" fontSize="9" fontFamily="Rubik, monospace" letterSpacing="2">18V · CORDLESS</text>
      <text x="79" y="156" textAnchor="middle" fill="#35c4e8" fontSize="9" fontFamily="Rubik, monospace" letterSpacing="2">2 × BATTERY</text>
    </svg>
  );
}
const STEPS = [
  { n: '01', t: 'Pick', b: 'Find a tool, check its dates — clashes are blocked on the spot.' },
  { n: '02', t: 'Ask', b: 'Request the dates. The lender approves; the tool is claimed atomically, so two people can never book the same drill.' },
  { n: '03', t: 'Use', b: 'Collect it, use it, bring it back on time and in one piece.' },
  { n: '04', t: 'Return', b: 'Your trust score moves with every return — good care is visible to every lender.' }
];
export default function Landing({ user }) {
  const [tools, setTools] = useState([]);
  useEffect(() => { toolsApi.list().then(setTools).catch(() => setTools([])); }, []);
  const count = tools.length;
  const featured = tools.slice(0, 6);
  const drill = tools.find(t => t.name === 'Cordless Drill 18V');
  return (
    <main className="page" id="main" tabIndex={-1}>
      <section className="hero" aria-label="Introduction">
        <div className="hero-copy">
          <p className="kicker"><span className="no">01 /</span> ToolShed · Community Tool Library &amp; Repair Café</p>
          <h1>Borrow the drill. <span className="accent">Fix the chair.</span></h1>
          <p className="lede">Why buy a tool you will use twice? The shed lends power tools, garden kit, kitchen gear and more — by the day, for the price of a coffee. Bring the broken toaster to the Repair Café and we fix most things on the spot.</p>
          <div className="hero-actions">
            <Link className="btn primary" to="/tools">Browse the shelves</Link>
            {!user && <Link className="btn" to="/register">Join the shed</Link>}
            <Link className="btn" to="/repairs">Book a repair</Link>
          </div>
          <p className="spec-line"><Scramble text={count > 0 ? `SPEC — ${count} TOOLS ON THE SHELVES · COUNTED LIVE` : 'SPEC — COUNTING THE SHELVES…'} /></p>
        </div>
        <div className="hero-panel">
          <DrillDrawing />
          <dl>
            <div><dt>Voltage</dt><dd>18V</dd></div>
            <div><dt>Batteries</dt><dd>2</dd></div>
            <div><dt>Deposit</dt><dd>₹10</dd></div>
            <div><dt>Borrows so far</dt><dd>{drill ? drill.borrowCount : '—'}</dd></div>
          </dl>
        </div>
      </section>
      <section className="rail-section" aria-label="Featured tools">
        <div className="rail-head">
          <h2>Featured on the shelves</h2>
          <span className="hint">SCROLL → · 0{featured.length} TOOLS</span>
        </div>
        <div className="rail">
          {featured.map(t => (
            <article key={t._id} className="rail-card">
              <div className="tool-glyph" style={{ viewTransitionName: `tool-glyph-${t._id}` }} aria-hidden="true">{t.category.slice(0, 1)}</div>
              <h3 style={{ viewTransitionName: `tool-title-${t._id}` }}><Link to={`/tools/${t._id}`}>{t.name}</Link></h3>
              <p className="tool-cat">{t.category} · {t.condition} · ₹{t.deposit} deposit</p>
              <p className="tool-foot"><span className={`status ${t.status}`}>{t.status}</span><span className="borrows">{t.borrowCount} borrow{t.borrowCount === 1 ? '' : 's'}</span></p>
            </article>
          ))}
        </div>
      </section>
      <section className="how" aria-label="How it works">
        <h2>How a borrow works</h2>
        <ol className="how-list">
          {STEPS.map(s => <li key={s.n}><span className="step-no">{s.n}</span><strong>{s.t}</strong><span>{s.b}</span></li>)}
        </ol>
      </section>
    </main>
  );
}
