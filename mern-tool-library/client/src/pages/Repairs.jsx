import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { repairsApi, CATEGORIES } from '../api.js';
export default function Repairs({ user }) {
  const [repairs, setRepairs] = useState([]);
  const [item, setItem] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [issue, setIssue] = useState('');
  const [suggested, setSuggested] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  async function load() { try { setRepairs(await repairsApi.list()); } catch (e) { setError(e.message); } }
  useEffect(() => { load(); }, []);
  async function book(e) {
    e.preventDefault(); setError(''); setMsg(''); setSuggested(null);
    if (!user) { setError('Sign in first — the demo accounts on the sign-in page work straight away.'); return; }
    try { const r = await repairsApi.create({ itemName: item, category, issue }); setSuggested(r.suggestedRepairer); setMsg(`Booked — “${item}” is in the queue.`); setItem(''); setIssue(''); await load(); }
    catch (err) { setError(err.message); }
  }
  async function act(fn) { setError(''); try { await fn(); await load(); } catch (e) { setError(e.message); } }
  return (
    <main className="page" id="main" tabIndex={-1}>
      <h1>The Repair Café</h1>
      <p className="lede">Bring the broken thing, not the bin bag. A repairer claims it, fixes what can be fixed, and tells you honestly what cannot.</p>
      <div className="repair-grid">
        <section className="form-card">
          <h2>Book a repair</h2>
          <form onSubmit={book}>
            <label>What’s broken?<input value={item} onChange={e => setItem(e.target.value)} placeholder="Toaster — won’t pop up" required /></label>
            <label>Category<select value={category} onChange={e => setCategory(e.target.value)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>What’s wrong?<textarea value={issue} onChange={e => setIssue(e.target.value)} rows={3} required /></label>
            {error && <p className="error" role="alert">{error}</p>}
            {msg && <p className="success" role="status">{msg}</p>}
            <button className="btn primary" type="submit">Book it in</button>
          </form>
          {suggested && (
            <div className="match-box">
              <h3>Suggested repairer: {suggested.name} — match {suggested.match.score}/100</h3>
              <ul className="factors">{suggested.match.factors.map(f => <li key={f.name}><span>{f.name}</span><strong>+{f.points} / {f.max}</strong><small>{f.detail}</small></li>)}</ul>
            </div>
          )}
        </section>
        <section>
          <h2>The queue</h2>
          {repairs.length === 0 ? <p className="empty">The bench is clear. Nothing waiting.</p> : (
            <ul className="repair-list">{repairs.map(r => (
              <li key={r._id} className="repair-card">
                <h3>{r.itemName}</h3>
                <p>{r.category} · {r.issue}</p>
                <p><span className={`status ${r.status}`}>{r.status}</span>{r.repairer ? ` · ${r.repairer.name}` : ''}{r.matchScore ? ` · match ${r.matchScore}` : ''}</p>
                {r.outcome && <p className="note">{r.outcome}</p>}
                <div className="loan-actions">
                  {['queued', 'diagnosed'].includes(r.status) && user?.role === 'repairer' && <button type="button" className="btn primary" onClick={() => act(() => repairsApi.claim(r._id))}>Claim this job</button>}
                  {['repairing', 'diagnosed'].includes(r.status) && (user?.role === 'repairer' || user?.role === 'admin') && <>
                    <button type="button" className="btn primary" onClick={() => act(() => repairsApi.complete(r._id, 'fixed', 'Fixed and tested.'))}>Mark fixed</button>
                    <button type="button" className="btn" onClick={() => act(() => repairsApi.complete(r._id, 'unfixable', 'Not fixable — parts no longer made.'))}>Unfixable</button>
                  </>}
                </div>
              </li>
            ))}</ul>
          )}
          {!user && <p className="note">Sign in to book a repair. <Link to="/login">Sign in</Link></p>}
        </section>
      </div>
    </main>
  );
}
