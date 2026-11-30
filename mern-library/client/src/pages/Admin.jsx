import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import Dialog from '../components/Dialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const MOTIFS = ['waves', 'mountain', 'moon', 'fan', 'plum', 'crane'];
const COLORS = ['#2E4A6B', '#C73E2C', '#3E5C43', '#5B4A68', '#B98A2F', '#6B1F1F'];

export default function Admin() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', author: '', year: '', genre: '', pages: '', language: 'English', description: '', copies: 2, coverColor: COLORS[0], motif: 'waves' });
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    api.adminDashboard()
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  if (!user) return <Navigate to="/auth" replace />;
  if (user.role !== 'librarian') {
    return (
      <div className="page">
        <div className="error-state" role="alert">This desk is for librarians only.</div>
        <p><Link to="/shelf">Back to my shelf</Link></p>
      </div>
    );
  }

  async function addBook(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.addBook(form);
      setMessage(`“${form.title}” is on the catalogue.`);
      setShowForm(false);
      setForm({ title: '', author: '', year: '', genre: '', pages: '', language: 'English', description: '', copies: 2, coverColor: COLORS[0], motif: 'waves' });
      load();
    } catch (err) { setMessage(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="page page-admin">
      <div className="page-head">
        <h1>Librarian&apos;s desk</h1>
        <p className="page-sub">Overdue books, today&apos;s returns, queues — and the catalogue itself.</p>
      </div>

      {message && <div className="inline-note" role="status">{message}</div>}
      {loading && <div className="skeleton-grid" aria-label="Loading desk"><div className="skeleton-card" /><div className="skeleton-card" /></div>}
      {error && <div className="error-state" role="alert">Could not load the desk: {error}</div>}

      {data && (
        <>
          <div className="stat-strip" role="list">
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.books}</span><span className="stat-label">Titles</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.copies}</span><span className="stat-label">Copies</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.members}</span><span className="stat-label">Members</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.activeLoans}</span><span className="stat-label">On loan</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.overdue}</span><span className="stat-label">Overdue</span></div>
            <div className="stat" role="listitem"><span className="stat-num">₹{data.stats.finesOutstanding}</span><span className="stat-label">Fines outstanding</span></div>
          </div>

          <div className="admin-grid">
            <section className="admin-panel">
              <h2>Overdue</h2>
              {data.overdue.length === 0 ? <p className="panel-empty">Nothing overdue. The shelves are behaving.</p> : (
                <ul className="admin-list">
                  {data.overdue.map((l) => (
                    <li key={l._id}>
                      <Link to={`/books/${l.book._id}`}>{l.book.title}</Link>
                      <span>{l.member.name} · {l.copy.code} · ₹{l.fine} fine</span>
                    </li>
                  ))}
                </ul>
              )}
              <h2>Due today</h2>
              {data.dueToday.length === 0 ? <p className="panel-empty">No returns due today.</p> : (
                <ul className="admin-list">
                  {data.dueToday.map((l) => (
                    <li key={l._id}>
                      <Link to={`/books/${l.book._id}`}>{l.book.title}</Link>
                      <span>{l.member.name} · {l.copy.code}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="admin-panel">
              <h2>Reservation queues</h2>
              {data.queues.length === 0 ? <p className="panel-empty">No one is waiting.</p> : (
                <ul className="admin-list">
                  {data.queues.map((r) => (
                    <li key={r._id}>
                      <Link to={`/books/${r.book._id}`}>{r.book.title}</Link>
                      <span>{r.member.name} · {r.status === 'ready' ? 'ready — pickup window open' : 'queued'}</span>
                    </li>
                  ))}
                </ul>
              )}
              <h2>Recent loans</h2>
              <ul className="admin-list">
                {data.recent.map((l) => (
                  <li key={l._id}>
                    <Link to={`/books/${l.book._id}`}>{l.book.title}</Link>
                    <span>{l.member.name} · {l.status} · due {fmtDate(l.dueAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section>
            <div className="section-head section-head--row">
              <h2>Catalogue management</h2>
              <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>Add a book</button>
            </div>
            <p className="panel-empty">Add titles here. To remove a title, open its detail page — a librarian control there asks for confirmation, and copies on loan block removal.</p>
            <p className="section-more"><Link to="/catalogue">Open the catalogue →</Link></p>
          </section>
        </>
      )}

      <Dialog open={showForm} onClose={() => setShowForm(false)} title="Add a book to the catalogue">
        <form onSubmit={addBook} className="form-grid">
          <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label>Author<input required value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></label>
          <label>Year published<input required type="number" min="1000" max="2026" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} /></label>
          <label>Genre<input required value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} placeholder="e.g. Classic" /></label>
          <label>Pages<input required type="number" min="1" value={form.pages} onChange={(e) => setForm({ ...form, pages: e.target.value })} /></label>
          <label>Copies<input type="number" min="1" max="10" value={form.copies} onChange={(e) => setForm({ ...form, copies: e.target.value })} /></label>
          <label>Language<input value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} /></label>
          <label>Cover motif
            <select value={form.motif} onChange={(e) => setForm({ ...form, motif: e.target.value })}>
              {MOTIFS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          <label className="form-wide">Cover colour
            <span className="color-pick">
              {COLORS.map((c) => (
                <button key={c} type="button" className={form.coverColor === c ? 'color-swatch color-swatch--active' : 'color-swatch'} style={{ background: c }} aria-label={`Cover colour ${c}`} aria-pressed={form.coverColor === c} onClick={() => setForm({ ...form, coverColor: c })} />
              ))}
            </span>
          </label>
          <label className="form-wide">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          <div className="dialog-actions form-wide">
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add to the catalogue'}</button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
