import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="panel empty-state">
        <p className="eyebrow mono">404 · reel missing</p>
        <h1>This reel is missing</h1>
        <p className="muted">That page fell off the reel. The screenings did not.</p>
        <p><Link to="/sessions" className="btn">Browse screenings</Link></p>
      </section>
    </main>
  );
}
