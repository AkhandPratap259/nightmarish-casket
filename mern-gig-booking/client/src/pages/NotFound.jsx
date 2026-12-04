import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page">
      <div className="wrap" style={{ maxWidth: '640px', textAlign: 'center' }}>
        <div className="clay">
          <p className="display" style={{ fontSize: '4rem', margin: 0 }}>404</p>
          <h1>Off the bill.</h1>
          <p>This page is not on the line-up. It may have moved, or the link may be wrong.</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="btn primary" to="/">Back home</Link>
            <Link className="btn ghost" to="/browse">Browse gigs</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
