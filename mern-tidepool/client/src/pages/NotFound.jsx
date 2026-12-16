import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="glass panel empty-state">
        <p className="eyebrow mono">404 · high tide</p>
        <h1>This pool is under water</h1>
        <p className="muted">The page you asked for is not on this shore. The walks are.</p>
        <p><Link to="/walks" className="btn">Browse walks</Link></p>
      </section>
    </main>
  );
}
