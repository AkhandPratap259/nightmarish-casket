import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="glass panel empty-state">
        <p className="eyebrow mono">404 · off track</p>
        <h1>You have run wide</h1>
        <p className="muted">The page you asked for is not on this circuit. The heats are.</p>
        <p><Link to="/heats" className="btn">Browse heats</Link></p>
      </section>
    </main>
  );
}
