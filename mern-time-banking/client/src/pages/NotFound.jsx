import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="wrap page">
      <div className="empty" style={{ padding: '64px 24px' }}>
        <h1 style={{ fontSize: '3rem' }}>404 — lost in the hive</h1>
        <p>This corner of HourHive doesn&rsquo;t exist. The offers and requests are one click away.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link className="btn btn-primary" to="/">Back home</Link>
          <Link className="btn btn-lime" to="/offers">Browse offers</Link>
        </div>
      </div>
    </div>
  );
}
