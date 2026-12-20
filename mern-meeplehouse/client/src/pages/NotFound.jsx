import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="panel empty-state">
        <p className="eyebrow mono">404 · off the table</p>
        <h1>This table is empty</h1>
        <p className="muted">That page rolled off the table. The game nights did not.</p>
        <p><Link to="/sessions" className="btn">Browse sessions</Link></p>
      </section>
    </main>
  );
}
