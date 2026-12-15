import React from 'react';
import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker mono">SIGNAL LOST · 404</p>
      <h1>That platform does not exist</h1>
      <p className="lede">No departure board here — the night trains leave from the main concourse.</p>
      <p><Link to="/departures" className="btn">Back to departures</Link></p>
    </main>
  );
}
