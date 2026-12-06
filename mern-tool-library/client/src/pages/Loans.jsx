import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { loansApi } from '../api.js';
export default function Loans({ user }) {
  const [loans, setLoans] = useState([]);
  const [scope, setScope] = useState('mine');
  const [error, setError] = useState('');
  const [returning, setReturning] = useState(null);
  const [condition, setCondition] = useState('good');
  const lastFocus = useRef(null);
  async function load() { try { setLoans(await loansApi.list(scope)); } catch (e) { setError(e.message); } }
  useEffect(() => { load(); }, [scope]);
  useEffect(() => {
    if (!returning) return;
    function key(e) { if (e.key === 'Escape') closeReturn(); }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [returning]);
  function openReturn(loan, btn) { lastFocus.current = btn; setReturning(loan); setCondition('good'); }
  function closeReturn() { setReturning(null); lastFocus.current?.focus(); }
  async function act(fn) { setError(''); try { await fn(); await load(); } catch (e) { setError(e.message); } }
  if (!user) return <main className="page" id="main" tabIndex={-1}><h1>My loans</h1><p>Sign in to see your loans. <Link to="/login">Sign in</Link></p></main>;
  return (
    <main className="page" id="main" tabIndex={-1}>
      <h1>My loans</h1>
      <p className="lede">Requests, approvals, returns and fines — late returns cost ₹2 a day and count against your trust score.</p>
      <div className="view-toggle" role="group" aria-label="Which loans">
        <button type="button" className={scope === 'mine' ? 'on' : ''} onClick={() => setScope('mine')}>Borrowing</button>
        <button type="button" className={scope === 'lending' ? 'on' : ''} onClick={() => setScope('lending')}>Lending</button>
        <button type="button" className={scope === '' ? 'on' : ''} onClick={() => setScope('')}>All mine</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {loans.length === 0 ? <div className="empty"><h2>No loans here yet</h2><p>Pick a tool on <Link to="/tools">the shelves</Link> and request some dates.</p></div> : (
        <ul className="loan-list">{loans.map(l => (
          <li key={l._id} className="loan-card">
            <h2>{l.tool?.name}</h2>
            <p>{new Date(l.startDate).toDateString()} – {new Date(l.endDate).toDateString()}</p>
            <p>Borrower: {l.borrower?.name} · Lender: {l.lender?.name}</p>
            <p><span className={`status ${l.status}`}>{l.status}</span>{l.fine ? ` · ₹${l.fine} fine (${l.lateDays} day${l.lateDays === 1 ? '' : 's'} late)` : ''}</p>
            <div className="loan-actions">
              {l.status === 'requested' && String(l.lender?._id || l.lender) === user.id && <button type="button" className="btn primary" onClick={() => act(() => loansApi.approve(l._id))}>Approve</button>}
              {['approved', 'out'].includes(l.status) && <button type="button" className="btn primary" onClick={(e) => openReturn(l, e.currentTarget)}>Return it</button>}
              {['requested', 'approved'].includes(l.status) && <button type="button" className="btn" onClick={() => act(() => loansApi.cancel(l._id))}>Cancel</button>}
            </div>
          </li>
        ))}</ul>
      )}
      {returning && (
        <div className="modal-backdrop" onClick={closeReturn}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="return-title" onClick={e => e.stopPropagation()}>
            <h2 id="return-title">Return {returning.tool?.name}</h2>
            <p>How is it coming back? This feeds the lender’s trust maths.</p>
            <label>Condition on return<select value={condition} onChange={e => setCondition(e.target.value)}><option value="excellent">Excellent</option><option value="good">Good</option><option value="fair">Fair — worn but working</option><option value="damaged">Damaged</option></select></label>
            <div className="modal-actions">
              <button type="button" className="btn primary" onClick={async () => { await act(() => loansApi.returnLoan(returning._id, condition)); closeReturn(); }}>Confirm return</button>
              <button type="button" className="btn" onClick={closeReturn}>Keep it for now</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
