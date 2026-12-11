import React from 'react';
import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker">Return to sender</p>
      <h1>This address does not exist</h1>
      <p className="lede">The card came back stamped “unknown”. Try the open exchanges instead.</p>
      <p><Link className="btn" to="/exchanges">Browse exchanges</Link></p>
    </main>
  );
}
