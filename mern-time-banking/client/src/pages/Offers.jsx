import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, exchangesApi, matchesApi, offersApi } from '../api';
import { useAuth } from '../context/AuthContext';

function OfferCard({ offer, onOpen }) {
  return (
    <article className="card offer-card">
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <span className="chip chip-pink">{offer.category}</span>
        <span className="chip">{offer.locationType}</span>
        {offer.neighbourhood && <span className="chip chip-plain">{offer.neighbourhood}</span>}
      </div>
      <h3 style={{ marginTop: 10 }}>{offer.title}</h3>
      <p className="grow" style={{ color: 'var(--ink-soft)' }}>{offer.description}</p>
      <div className="tag-row">{(offer.tags || []).map((t) => <span className="tag" key={t}>#{t}</span>)}</div>
      <div className="provider-line">
        <span className="avatar" aria-hidden="true">{(offer.provider?.name || '?')[0]}</span>
        <div>
          <b>{offer.provider?.name}</b>
          <div className="meta">
            {offer.provider?.ratingCount > 0
              ? `★ ${offer.provider.ratingAvg.toFixed(1)} (${offer.provider.ratingCount})`
              : 'No ratings yet'}
          </div>
        </div>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
          {offer.hoursAvailable}h left
        </span>
      </div>
      <div className="offer-foot">
        <span className="meta">{new Date(offer.createdAt).toLocaleDateString('en-GB')}</span>
        <button className="btn btn-sm btn-primary" type="button" onClick={() => onOpen(offer)}>View &amp; book</button>
      </div>
    </article>
  );
}

export default function Offers() {
  const { user } = useAuth();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [locationType, setLocationType] = useState('');
  const [selected, setSelected] = useState(null);
  const [matches, setMatches] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Gardening', description: '', hoursAvailable: 2, locationType: 'either', neighbourhood: '', tags: '' });
  const [book, setBook] = useState({ hours: 1, scheduledAt: '', notes: '' });
  const [status, setStatus] = useState('');
  const [formError, setFormError] = useState('');
  const closeRef = useRef(null);
  const lastFocus = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (q) params.q = q;
    if (category) params.category = category;
    if (locationType) params.locationType = locationType;
    offersApi.list(params)
      .then((d) => { setOffers(d.offers); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, category, locationType]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onUpdate = () => load();
    window.addEventListener('hive:update', onUpdate);
    return () => window.removeEventListener('hive:update', onUpdate);
  }, [load]);

  function openOffer(offer) {
    lastFocus.current = document.activeElement;
    setSelected(offer);
    setMatches(null);
    setBook({ hours: 1, scheduledAt: '', notes: '' });
    setStatus('');
    setFormError('');
    matchesApi.forOffer(offer._id).then((d) => setMatches(d.matches)).catch(() => {});
  }
  function closeDialog() {
    setSelected(null);
    setShowCreate(false);
    if (lastFocus.current?.focus) lastFocus.current.focus();
  }

  useEffect(() => {
    if ((selected || showCreate) && closeRef.current) closeRef.current.focus();
  }, [selected, showCreate]);

  function onDialogKey(e) {
    if (e.key === 'Escape') closeDialog();
  }

  async function createOffer(e) {
    e.preventDefault();
    setFormError('');
    try {
      await offersApi.create({
        ...form,
        hoursAvailable: Number(form.hoursAvailable),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean)
      });
      setShowCreate(false);
      setStatus('Offer posted — the hive can see it now.');
      load();
    } catch (err) { setFormError(err.message); }
  }

  async function bookOffer(e) {
    e.preventDefault();
    setFormError('');
    try {
      const { exchange } = await exchangesApi.create({
        offerId: selected._id,
        hours: Number(book.hours),
        scheduledAt: book.scheduledAt || undefined,
        notes: book.notes
      });
      setStatus(`Booked — exchange is proposed. The provider confirms it, and your ${book.hours}h will be held in escrow.`);
      setSelected(null);
      load();
    } catch (err) { setFormError(err.message); }
  }

  const isOwner = selected && user && String(selected.provider?._id || selected.provider) === user.id;

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Offers from the hive</h1>
        <p className="lede">Real skills from real neighbours, priced in hours. Book one and the credits are only held — never spent — until the help is done.</p>
      </div>
      {status && <p className="banner banner-success" role="status">{status}</p>}
      {error && <p className="banner banner-error" role="alert">{error}</p>}
      <div className="toolbar" role="search">
        <input className="input" type="search" placeholder="Search offers…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search offers" />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="input" value={locationType} onChange={(e) => setLocationType(e.target.value)} aria-label="Filter by location type">
          <option value="">Anywhere</option>
          <option value="remote">Remote</option>
          <option value="in-person">In person</option>
          <option value="either">Either</option>
        </select>
        {user && <button className="btn btn-lime" type="button" onClick={() => { lastFocus.current = document.activeElement; setShowCreate(true); }}>+ Offer help</button>}
        {!user && <Link className="btn btn-primary" to="/login">Sign in to offer help</Link>}
      </div>

      {loading ? (
        <div className="list-grid" aria-label="Loading offers">
          {[0, 1, 2].map((i) => <div className="skeleton" key={i} />)}
        </div>
      ) : offers.length === 0 ? (
        <div className="empty">
          <h3>No offers match that search</h3>
          <p>Try a different category, or be the first to offer this skill.</p>
          {user && <button className="btn btn-primary" type="button" onClick={() => setShowCreate(true)}>Post the first offer</button>}
        </div>
      ) : (
        <div className="list-grid">
          {offers.map((o) => <OfferCard key={o._id} offer={o} onOpen={openOffer} />)}
        </div>
      )}

      {selected && (
        <div className="dialog-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeDialog(); }} onKeyDown={onDialogKey}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="offer-title">
            <div className="dialog-head">
              <h2 id="offer-title">{selected.title}</h2>
              <button ref={closeRef} className="icon-btn" type="button" onClick={closeDialog} aria-label="Close dialog">✕</button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span className="chip chip-pink">{selected.category}</span>
              <span className="chip">{selected.locationType}</span>
              {selected.neighbourhood && <span className="chip chip-plain">{selected.neighbourhood}</span>}
              <span className="chip chip-lime">{selected.hoursAvailable}h available</span>
            </div>
            <p>{selected.description}</p>
            <div className="tag-row">{(selected.tags || []).map((t) => <span className="tag" key={t}>#{t}</span>)}</div>
            <div className="provider-line">
              <span className="avatar" aria-hidden="true">{(selected.provider?.name || '?')[0]}</span>
              <div>
                <b>{selected.provider?.name}</b>
                <div className="meta">{selected.provider?.bio || ''}</div>
                <div className="meta">
                  {selected.provider?.ratingCount > 0 ? `★ ${selected.provider.ratingAvg.toFixed(1)} from ${selected.provider.ratingCount} reviews` : 'No ratings yet'}
                  {(selected.provider?.skills || []).length > 0 && ` · Skills: ${selected.provider.skills.join(', ')}`}
                </div>
              </div>
            </div>

            {isOwner && matches && matches.length > 0 && (
              <section style={{ marginTop: 20 }} aria-label="Requests matching this offer">
                <h3>Requests that match this offer</h3>
                {matches.slice(0, 3).map((m) => (
                  <div className="factor" key={m.request._id}>
                    <span><b>{m.request.title}</b> — {m.request.requester?.name} · needs {m.request.hoursNeeded}h</span>
                    <b>{m.score}/100</b>
                  </div>
                ))}
                <p className="hint">Scores come from the match engine — same category, shared keywords, urgency, location fit and hours fit.</p>
              </section>
            )}

            {user && !isOwner && (
              <form onSubmit={bookOffer} style={{ marginTop: 20 }}>
                <h3>Book this offer</h3>
                {formError && <p className="banner banner-error" role="alert">{formError}</p>}
                <div className="field">
                  <label htmlFor="book-hours">Hours (0.5–8, half-hour steps)</label>
                  <input id="book-hours" className="input" type="number" min="0.5" max="8" step="0.5" required
                    value={book.hours} onChange={(e) => setBook({ ...book, hours: e.target.value })} />
                  <span className="hint">Your balance: {user.credits}h spendable. Confirming holds the hours in escrow.</span>
                </div>
                <div className="field">
                  <label htmlFor="book-when">When (optional)</label>
                  <input id="book-when" className="input" type="datetime-local"
                    value={book.scheduledAt} onChange={(e) => setBook({ ...book, scheduledAt: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="book-notes">Notes for the provider (optional)</label>
                  <textarea id="book-notes" className="input" value={book.notes}
                    onChange={(e) => setBook({ ...book, notes: e.target.value })} placeholder="Anything they should know before they confirm?" />
                </div>
                <button className="btn btn-primary btn-block" type="submit">Book {book.hours}h of help</button>
              </form>
            )}
            {!user && <p style={{ marginTop: 20 }}><Link to="/login">Sign in</Link> to book this offer.</p>}
            {isOwner && <p style={{ marginTop: 20 }} className="meta">This is your offer — neighbours book it from here.</p>}
          </div>
        </div>
      )}

      {showCreate && (
        <div className="dialog-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeDialog(); }} onKeyDown={onDialogKey}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="create-offer-title">
            <div className="dialog-head">
              <h2 id="create-offer-title">Offer your help</h2>
              <button ref={closeRef} className="icon-btn" type="button" onClick={closeDialog} aria-label="Close dialog">✕</button>
            </div>
            <form onSubmit={createOffer}>
              {formError && <p className="banner banner-error" role="alert">{formError}</p>}
              <div className="field">
                <label htmlFor="of-title">What can you do?</label>
                <input id="of-title" className="input" required value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Beginner guitar — four chords in a week" />
              </div>
              <div className="field">
                <label htmlFor="of-cat">Skill category</label>
                <select id="of-cat" className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="of-desc">Description</label>
                <textarea id="of-desc" className="input" required value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What exactly will you do, and what should the other person bring or prepare?" />
              </div>
              <div className="field">
                <label htmlFor="of-hours">Hours you can give in total</label>
                <input id="of-hours" className="input" type="number" min="0.5" max="40" step="0.5" required
                  value={form.hoursAvailable} onChange={(e) => setForm({ ...form, hoursAvailable: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="of-loc">Where</label>
                <select id="of-loc" className="input" value={form.locationType} onChange={(e) => setForm({ ...form, locationType: e.target.value })}>
                  <option value="either">Either — remote or in person</option>
                  <option value="remote">Remote</option>
                  <option value="in-person">In person</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="of-nb">Neighbourhood (optional)</label>
                <input id="of-nb" className="input" value={form.neighbourhood} onChange={(e) => setForm({ ...form, neighbourhood: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="of-tags">Tags, comma separated (optional)</label>
                <input id="of-tags" className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="guitar, beginner, chords" />
              </div>
              <button className="btn btn-primary btn-block" type="submit">Post offer</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
