import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="wrap">
      <section className="section" aria-labelledby="nf-title">
        <div className="state-box" style={{ padding: '72px 24px' }}>
          <svg viewBox="0 0 200 120" width="200" height="120" style={{ margin: '0 auto 12px' }} role="img" aria-label="A small bare tree">
            <ellipse cx="100" cy="108" rx="70" ry="7" fill="#dfe8cf" />
            <path d="M100 108 C 98 84 92 66 80 50 M100 108 C 102 82 108 62 120 48 M100 108 C 100 88 100 72 100 58" fill="none" stroke="#5a4632" strokeWidth="5" strokeLinecap="round" />
            <circle cx="78" cy="46" r="12" fill="#a8bf8f" />
            <circle cx="122" cy="44" r="12" fill="#a8bf8f" />
            <circle cx="100" cy="54" r="12" fill="#6d8f4e" />
          </svg>
          <h1 id="nf-title" style={{ fontSize: '2.4rem' }}>This path has no leaves yet</h1>
          <p>The page you are looking for does not exist — or it moved to a sunnier spot.</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 20 }}>
            <Link className="btn" to="/">Back home</Link>
            <Link className="btn ghost" to="/opportunities">Browse opportunities</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
