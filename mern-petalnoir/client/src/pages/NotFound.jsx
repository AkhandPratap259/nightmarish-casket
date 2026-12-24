import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="panel empty-state">
        <p className="eyebrow mono">404 · wilted</p>
        <h1>This stem has wilted</h1>
        <p className="muted">That page has wilted. The workshops have not.</p>
        <p><Link to="/sessions" className="btn">Browse workshops</Link></p>
      </section>
    </main>
  );
}
