import React from 'react';
import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">404 · blank washi</p>
      <h1>This page was never painted.</h1>
      <p className="lede">The stroke you followed ends here. Return to the studio calendar.</p>
      <Link to="/sessions" className="btn">Browse sessions</Link>
    </main>
  );
}
