import React from 'react';
import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">404 · cold glass</p>
      <h1>This piece cracked.</h1>
      <p className="lede">The page you asked for is not in the annealer, the studio, or anywhere we keep finished work.</p>
      <p><Link to="/" className="btn">Back to the furnace</Link></p>
    </main>
  );
}
