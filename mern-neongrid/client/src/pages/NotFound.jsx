import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="panel empty-state">
        <p className="eyebrow mono">404 · cabinet dark</p>
        <h1>This cabinet is dark</h1>
        <p className="muted">That page went dark. The arcade nights did not.</p>
        <p><Link to="/sessions" className="btn">Browse arcade nights</Link></p>
      </section>
    </main>
  );
}
