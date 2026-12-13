import React from 'react';
import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">404 · off the map</p>
      <h1>No trail here.</h1>
      <p className="lede">The page you asked for is not on any contour line we keep. Head back to the trailhead and pick a marked route.</p>
      <p><Link to="/" className="btn">Back to the trailhead</Link></p>
    </main>
  );
}
