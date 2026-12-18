import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="glass panel empty-state">
        <p className="eyebrow mono">404 · off the sheet</p>
        <h1>This sheet is blank</h1>
        <p className="muted">The page you asked for is not on this drawing. The sessions are.</p>
        <p><Link to="/sessions" className="btn">Browse sessions</Link></p>
      </section>
    </main>
  );
}
