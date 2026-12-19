import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="panel empty-state">
        <p className="eyebrow mono">404 · off the press bed</p>
        <h1>This plate is blank</h1>
        <p className="muted">The page you asked for never made it to press. The sessions did.</p>
        <p><Link to="/sessions" className="btn">Browse sessions</Link></p>
      </section>
    </main>
  );
}
