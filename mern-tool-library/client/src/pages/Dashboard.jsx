import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api.js';
export default function Dashboard({ user }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { dashboardApi.analytics().then(setD).catch(e => setError(e.message)); }, []);
  if (!user) return <main className="page" id="main" tabIndex={-1}><h1>The shed desk</h1><p>Sign in to see the desk. <Link to="/login">Sign in</Link></p></main>;
  if (error) return <main className="page" id="main" tabIndex={-1}><h1>The shed desk</h1><p className="error">{error}</p></main>;
  if (!d) return <main className="page" id="main" tabIndex={-1}><p>Loading the desk…</p></main>;
  const maxCat = Math.max(1, ...Object.values(d.byCategory));
  return (
    <main className="page" id="main" tabIndex={-1}>
      <h1>The shed desk</h1>
      <p className="lede">Live figures from the shed — every number is computed from real loans, tools and repairs, not typed in.</p>
      <section className="spec-grid" aria-label="Shed figures">
        <div className="spec-panel wide" data-spec="SPEC 01"><strong>{d.tools}</strong><span>tools on the shelves</span></div>
        <div className="spec-panel" data-spec="SPEC 02"><strong>{d.available}</strong><span>available now</span></div>
        <div className="spec-panel" data-spec="SPEC 03"><strong>{d.activeLoans}</strong><span>loans out</span></div>
        <div className="spec-panel warn" data-spec="SPEC 04"><strong>{d.overdue}</strong><span>overdue</span></div>
        <div className="spec-panel" data-spec="SPEC 05"><strong>₹{d.finesOwed}</strong><span>fines owed</span></div>
        <div className="spec-panel" data-spec="SPEC 06"><strong>{d.repairsQueued}</strong><span>repairs queued</span></div>
        <div className="spec-panel" data-spec="SPEC 07"><strong>{d.repairsFixed}</strong><span>repairs fixed</span></div>
      </section>
      <div className="dash-grid">
        <section className="detail-card">
          <h2>Tools by category</h2>
          <ul className="bars">{Object.entries(d.byCategory).map(([c, n]) => (
            <li key={c}><span>{c}</span><div className="bar"><i style={{ width: `${Math.round(n / maxCat * 100)}%` }} /></div><strong>{n}</strong></li>
          ))}</ul>
        </section>
        <section className="detail-card">
          <h2>Trust leaderboard</h2>
          <ol className="board">{d.trustBoard.map((m, i) => <li key={m.id}><span>{i + 1}. {m.name} <small>({m.role})</small></span><strong>{m.trust}/100</strong></li>)}</ol>
        </section>
        <section className="detail-card">
          <h2>Recent loans</h2>
          {d.recent.length === 0 ? <p>No loans yet.</p> : <ul>{d.recent.map(r => <li key={r.id}>{r.borrower || 'Someone'} · {r.status}</li>)}</ul>}
        </section>
      </div>
    </main>
  );
}
