import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, exchangesApi, matchesApi, requestsApi } from '../api';
import { useAuth } from '../context/AuthContext';

const URGENCY = { high: 'chip-pink', normal: 'chip-lime', low: 'chip-plain' };

export default function Requests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [urgency, setUrgency] = useState('');
  const [selected, setSelected] = useState(null);
  const [matches, setMatches] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Gardening', description: '', hoursNeeded: 2, urgency: 'normal', preferredTime: '', locationType: 'either', neighbourhood: '' });
  const [answer, setAnswer] = useState({ hours: 1, scheduledAt: '', notes: '' });
  const [status, setStatus] = useState('');
  const [formError, setFormError] = useState('');
  const closeRef = useRef(null);
  const lastFocus = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (q) params.q = q;
    if (category) params.category = category;
    if (urgency) params.urgency = urgency;
    requestsApi.list(params)
      .then((d) => { setRequests(d.requests); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, category, urgency]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onUpdate = () => load();
    window.addEventListener('hive:update', onUpdate);
    return () => window.removeEventListener('hive:update', onUpdate);
  }, [load]);

  function openRequest(r) {
    lastFocus.current = document.activeElement;
    setSelected(r);
    setMatches(null);
    setAnswer({ hours: 1, scheduledAt: '', notes: '' });
    setStatus('');
    setFormError('');
    if (user) matchesApi.forRequest(r._id).then((d) => setMatches(d.matches)).catch(() => {});
  }
  function closeDialog() {
    setSelected(null);
    setShowCreate(false);
    if (lastFocus.current?.focus) lastFocus.current.focus();
  }
  useEffect(() => {
    if ((selected || showCreate) && closeRef.current) closeRef.current.focus();
  }, [selected, showCreate]);
  function onDialogKey(e) { if (e.key === 'Escape') closeDialog(); }

  async function createRequest(e) {
    e.preventDefault();
    setFormError('');
    try {
      await requestsApi.create({ ...form, hoursNeeded: Number(form.hoursNeeded) });
      setShowCreate(false);
      setStatus('Request posted — the match engine is already scoring offers for it.');
      load();
    } catch (err) { setFormError(err.message); }
  }

  async function answerRequest(e) {
    e.preventDefault();
    setFormError('');
    try {
      await exchangesApi.create({
        requestId: selected._id,
        hours: Number(answer.hours),
        scheduledAt: answer.scheduledAt || undefined,
        notes: answer.notes
      });
      setStatus('Offered to help — the requester will see your proposal in their exchanges.');
      setSelected(null);
      load();
    } catch (err) { setFormError(err.message); }
  }

  const isOwner = selected && user && String(selected.requester?._id || selected.requester) === user.id;

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Requests for help</h1>
        <p className="lede">Neighbours asking for a hand — in hours, not rupees. Answer one and you earn the hours you give.</p>
      </div>
      {status && <p className="banner banner-success" role="status">{status}</p>}
      {error && <p className="banner banner-error" role="alert">{error}</p>}
      <div className="toolbar" role="search">
        <input className="input" type="search" placeholder="Search requests…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search requests" />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="input" value={urgency} onChange={(e) => setUrgency(e.target.value)} aria-label="Filter by urgency">
          <option value="">Any urgency</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
        {user && <button className="btn btn-lime" type="button" onClick={() => { lastFocus.current = document.activeElement; setShowCreate(true); }}>+ Ask for help</button>}
        {!user && <Link className="btn btn-primary" to="/login">Sign in to ask for help</Link>}
      </div>

      {loading ? (
        <div className="list-grid" aria-label="Loading requests">
          {[0, 1, 2].map((i) => <div className="skeleton" key={i} />)}
        </div>
      ) : requests.length === 0 ? (
        <div className="empty">
          <h3>No open requests match that search</h3>
          <p>Try a different filter — or post the first request in this category.</p>
        </div>
      ) : (
        <div className="list-grid">
          {requests.map((r) => (
            <article className="card offer-card" key={r._id}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="chip chip-pink">{r.category}</span>
                <span className={`chip ${URGENCY[r.urgency] || 'chip-plain'}`}>{r.urgency} urgency</span>
                {r.neighbourhood && <span className="chip chip-plain">{r.neighbourhood}</span>}
              </div>
              <h3 style={{ marginTop: 10 }}>{r.title}</h3>
              <p className="grow" style={{ color: 'var(--ink-soft)' }}>{r.description}</p>
              <div className="provider-line">
                <span className="avatar" aria-hidden="true">{(r.requester?.name || '?')[0]}</span>
                <div>
                  <b>{r.requester?.name}</b>
                  <div className="meta">{r.preferredTime ? `Prefers: ${r.preferredTime}` : r.locationType}</div>
                </div>
                <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                  {r.hoursNeeded}h needed
                </span>
              </div>
              <div className="offer-foot">
                <span className="meta">{new Date(r.createdAt).toLocaleDateString('en-GB')}</span>
                <button className="btn btn-sm btn-primary" type="button" onClick={() => openRequest(r)}>View matches</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div className="dialog-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeDialog(); }} onKeyDown={onDialogKey}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="request-title">
            <div className="dialog-head">
              <h2 id="request-title">{selected.title}</h2>
              <button ref={closeRef} className="icon-btn" type="button" onClick={closeDialog} aria-label="Close dialog">✕</button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="chip chip-pink">{selected.category}</span>
              <span className={`chip ${URGENCY[selected.urgency] || 'chip-plain'}`}>{selected.urgency} urgency</span>
              <span className="chip">{selected.locationType}</span>
              <span className="chip chip-lime">{selected.hoursNeeded}h needed</span>
            </div>
            <p>{selected.description}</p>
            <p className="meta">
              Asked by <b>{selected.requester?.name}</b>
              {selected.requester?.ratingCount > 0 && ` · ★ ${selected.requester.ratingAvg.toFixed(1)} from ${selected.requester.ratingCount} reviews`}
              {selected.preferredTime && ` · Prefers ${selected.preferredTime}`}
            </p>

            {matches && (
              <section style={{ marginTop: 20 }} aria-label="Best matching offers">
                <h3>Best matching offers — with the working shown</h3>
                {matches.length === 0 && <p className="meta">No open offers yet. Check back, or answer it yourself below.</p>}
                {matches.slice(0, 3).map((m) => (
                  <div key={m.offer._id} style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 12, marginBottom: 10 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span className="match-score" aria-label={`Match score ${m.score} out of 100`}>{m.score}</span>
                      <div>
                        <b>{m.offer.title}</b>
                        <div className="meta">{m.offer.provider?.name} · {m.offer.hoursAvailable}h available · {m.offer.locationType}</div>
                      </div>
                    </div>
                    {m.factors.map((f) => (
                      <div className="factor" key={f.name}>
                        <span>{f.name}</span>
                        <b>{f.points}/{f.max}</b>
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            )}

            {user && !isOwner && (
              <form onSubmit={answerRequest} style={{ marginTop: 20 }}>
                <h3>Answer this request</h3>
                {formError && <p className="banner banner-error" role="alert">{formError}</p>}
                <div className="field">
                  <label htmlFor="ans-hours">Hours you can give (0.5–8, half-hour steps)</label>
                  <input id="ans-hours" className="input" type="number" min="0.5" max="8" step="0.5" required
                    value={answer.hours} onChange={(e) => setAnswer({ ...answer, hours: e.target.value })} />
                  <span className="hint">You earn the hours you give — they land in your balance when the exchange completes.</span>
                </div>
                <div className="field">
                  <label htmlFor="ans-when">When (optional)</label>
                  <input id="ans-when" className="input" type="datetime-local"
                    value={answer.scheduledAt} onChange={(e) => setAnswer({ ...answer, scheduledAt: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="ans-notes">Notes for the requester (optional)</label>
                  <textarea id="ans-notes" className="input" value={answer.notes}
                    onChange={(e) => setAnswer({ ...answer, notes: e.target.value })} />
                </div>
                <button className="btn btn-primary btn-block" type="submit">Offer {answer.hours}h of help</button>
              </form>
            )}
            {!user && <p style={{ marginTop: 20 }}><Link to="/login">Sign in</Link> to answer this request.</p>}
          </div>
        </div>
      )}

      {showCreate && (
        <div className="dialog-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeDialog(); }} onKeyDown={onDialogKey}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="create-request-title">
            <div className="dialog-head">
              <h2 id="create-request-title">Ask for help</h2>
              <button ref={closeRef} className="icon-btn" type="button" onClick={closeDialog} aria-label="Close dialog">✕</button>
            </div>
            <form onSubmit={createRequest}>
              {formError && <p className="banner banner-error" role="alert">{formError}</p>}
              <div className="field">
                <label htmlFor="rq-title">What do you need?</label>
                <input id="rq-title" className="input" required value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Fix the leaking kitchen tap" />
              </div>
              <div className="field">
                <label htmlFor="rq-cat">Skill category</label>
                <select id="rq-cat" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="rq-desc">Description</label>
                <textarea id="rq-desc" className="input" required value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What exactly is needed, and what will you provide (parts, tools, space)?" />
              </div>
              <div className="field">
                <label htmlFor="rq-hours">Hours needed</label>
                <input id="rq-hours" className="input" type="number" min="0.5" max="40" step="0.5" required
                  value={form.hoursNeeded} onChange={(e) => setForm({ ...form, hoursNeeded: e.target.value })} />
                <span className="hint">Your balance: {user?.credits ?? 0}h. Confirming an exchange holds the hours in escrow.</span>
              </div>
              <div className="field">
                <label htmlFor="rq-urg">Urgency</label>
                <select id="rq-urg" className="input" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
                  <option value="low">Low — whenever</option>
                  <option value="normal">Normal — this week</option>
                  <option value="high">High — as soon as possible</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="rq-when">Preferred time (optional)</label>
                <input id="rq-when" className="input" value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} placeholder="e.g. Saturday morning" />
              </div>
              <div className="field">
                <label htmlFor="rq-loc">Where</label>
                <select id="rq-loc" className="input" value={form.locationType} onChange={(e) => setForm({ ...form, locationType: e.target.value })}>
                  <option value="either">Either — remote or in person</option>
                  <option value="remote">Remote</option>
                  <option value="in-person">In person</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="rq-nb">Neighbourhood (optional)</label>
                <input id="rq-nb" className="input" value={form.neighbourhood} onChange={(e) => setForm({ ...form, neighbourhood: e.target.value })} />
              </div>
              <button className="btn btn-primary btn-block" type="submit">Post request</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
