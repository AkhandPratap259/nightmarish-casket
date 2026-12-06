import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toolsApi, loansApi } from '../api.js';
import TrustGauge from '../components/TrustGauge.jsx';
function iso(d) { return new Date(d).toISOString().slice(0, 10); }
export default function ToolDetail({ user }) {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [start, setStart] = useState(iso(Date.now() + 86400000));
  const [end, setEnd] = useState(iso(Date.now() + 3 * 86400000));
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { toolsApi.get(id).then(setData).catch(e => setError(e.message)); }, [id]);
  async function request(e) {
    e.preventDefault(); setError(''); setMsg('');
    if (!user) { setError('Sign in first — the demo accounts on the sign-in page work straight away.'); return; }
    try { const loan = await loansApi.create({ toolId: id, startDate: start, endDate: end }); setMsg(`Requested — loan ${loan._id.slice(-6)} is waiting for the lender. Check My loans for its status.`); }
    catch (err) { setError(err.message + (err.data?.clashStart ? ` (${new Date(err.data.clashStart).toDateString()} – ${new Date(err.data.clashEnd).toDateString()})` : '')); }
  }
  if (error && !data) return <main className="page" id="main" tabIndex={-1}><h1>Tool not found</h1><p className="error">{error}</p><p><Link to="/tools">Back to the shelves</Link></p></main>;
  if (!data) return <main className="page" id="main" tabIndex={-1}><p>Loading the tool…</p></main>;
  const { tool, ownerTrust, activeLoans } = data;
  return (
    <main className="page detail" id="main" tabIndex={-1}>
      <p><Link to="/tools">← Back to the shelves</Link></p>
      <div className="detail-head">
        <div className="tool-glyph" style={{ viewTransitionName: `tool-glyph-${tool._id}` }} aria-hidden="true">{tool.category.slice(0, 1)}</div>
        <h1 style={{ viewTransitionName: `tool-title-${tool._id}` }}>{tool.name}</h1>
      </div>
      <p className="lede">{tool.description}</p>
      <div className="detail-grid">
        <section className="detail-card">
          <dl>
            <div><dt>Category</dt><dd>{tool.category}</dd></div>
            <div><dt>Condition</dt><dd>{tool.condition}</dd></div>
            <div><dt>Status</dt><dd><span className={`status ${tool.status}`}>{tool.status}</span></dd></div>
            <div><dt>Deposit</dt><dd>₹{tool.deposit} · late returns cost ₹2 a day</dd></div>
            <div><dt>Lent by</dt><dd>{tool.owner?.name} ({tool.owner?.role}){tool.owner?.neighbourhood ? ` · ${tool.owner.neighbourhood}` : ''}</dd></div>
            <div><dt>Borrows so far</dt><dd>{tool.borrowCount}</dd></div>
          </dl>
          <h2>Booked dates</h2>
          {activeLoans.length === 0 ? <p>No active bookings — any dates are free.</p> : (
            <ul>{activeLoans.map(l => <li key={l._id}>{new Date(l.startDate).toDateString()} – {new Date(l.endDate).toDateString()} · {l.status} · {l.borrower?.name}</li>)}</ul>
          )}
        </section>
        <section className="detail-card">
          <h2>Lender trust</h2>
          <TrustGauge trust={ownerTrust} />
        </section>
        <section className="detail-card">
          <h2>Request this tool</h2>
          <form onSubmit={request}>
            <label>From<input type="date" value={start} onChange={e => setStart(e.target.value)} required /></label>
            <label>To<input type="date" value={end} onChange={e => setEnd(e.target.value)} required /></label>
            {error && <p className="error" role="alert">{error}</p>}
            {msg && <p className="success" role="status">{msg}</p>}
            <button className="btn primary" type="submit" disabled={tool.status !== 'available'}>{tool.status === 'available' ? 'Request these dates' : `Unavailable — ${tool.status}`}</button>
          </form>
          <p className="note">Overlapping dates are refused with the clashing booking named, so you never wait on a loan that cannot happen.</p>
        </section>
      </div>
    </main>
  );
}
