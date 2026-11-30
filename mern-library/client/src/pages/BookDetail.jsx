import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import BookArt from '../components/BookArt.jsx';
import Dialog from '../components/Dialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, celebrate } = useAuth();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmBorrow, setConfirmBorrow] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  function load() {
    setLoading(true);
    api.book(id)
      .then((b) => { setBook(b); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, [id]);

  async function borrow() {
    setBusy(true);
    setMessage('');
    try {
      const data = await api.borrow(book._id);
      setConfirmBorrow(false);
      setMessage(`Borrowed — due ${fmtDate(data.loan.dueAt)}. Bring it back on time and keep your promise.`);
      if (data.newSeals && data.newSeals.length) celebrate(`New seal earned: ${data.newSeals.join(', ')}`);
      load();
    } catch (e) {
      setMessage(e.message);
    } finally { setBusy(false); }
  }

  async function reserve() {
    setBusy(true);
    setMessage('');
    try {
      const data = await api.reserve(book._id);
      setMessage(`You are #${data.position} in the queue. When a copy comes back you get a 48-hour pickup window.`);
      load();
    } catch (e) {
      setMessage(e.message);
    } finally { setBusy(false); }
  }

  async function pickup() {
    setBusy(true);
    setMessage('');
    try {
      const data = await api.pickup(book.myReservation.id);
      setMessage(`Picked up — due ${fmtDate(data.loan.dueAt)}.`);
      if (data.newSeals && data.newSeals.length) celebrate(`New seal earned: ${data.newSeals.join(', ')}`);
      load();
    } catch (e) {
      setMessage(e.message);
    } finally { setBusy(false); }
  }

  async function removeBook() {
    setBusy(true);
    setMessage('');
    try {
      await api.deleteBook(book._id);
      navigate('/catalogue');
    } catch (e) {
      setMessage(e.message);
      setConfirmRemove(false);
    } finally { setBusy(false); }
  }

  if (loading) return <div className="page"><div className="skeleton-detail" aria-label="Loading book" /></div>;
  if (error || !book) {
    return (
      <div className="page">
        <div className="error-state" role="alert">Could not load this book: {error || 'not found'}</div>
        <p><Link to="/catalogue">← Back to the catalogue</Link></p>
      </div>
    );
  }

  const ready = book.myReservation && book.myReservation.status === 'ready';
  const queued = book.myReservation && book.myReservation.status === 'queued';

  return (
    <div className="page page-detail">
      <p className="crumb"><Link to="/catalogue">← Catalogue</Link></p>
      {/* Split screen (B2): sticky cover half, scrolling detail half. */}
      <div className="detail-split">
        <div className="detail-sticky">
          <BookArt book={book} large />
          <p className="vertical-text detail-vertical" aria-hidden="true">{book.genre}</p>
          <div className="detail-facts">
            <p><span>Author</span> {book.author}</p>
            <p><span>Published</span> {book.year}</p>
            <p><span>Pages</span> {book.pages}</p>
            <p><span>Language</span> {book.language}</p>
            <p><span>Genre</span> {book.genre}</p>
          </div>
        </div>

        <div className="detail-main">
          <h1>{book.title}</h1>
          <p className="detail-author">by {book.author}</p>
          <p className="detail-desc">{book.description}</p>

          <div className="forecast-card">
            <h2>Availability</h2>
            <p className="forecast-line">
              <strong>{book.available}</strong> of {book.totalCopies} {book.totalCopies === 1 ? 'copy' : 'copies'} on the shelf
              {book.queueLength > 0 && <> · <strong>{book.queueLength}</strong> {book.queueLength === 1 ? 'reader' : 'readers'} waiting</>}
            </p>
            {book.available === 0 && book.earliestReturn && (
              <p className="forecast-line">Earliest copy expected back: <strong>{fmtDate(book.earliestReturn)}</strong> (estimate — the loan may be returned early or late).</p>
            )}
            {book.available === 0 && !book.earliestReturn && (
              <p className="forecast-line">No copy is on loan right now, but the shelf is empty — ask a librarian.</p>
            )}
          </div>

          {message && <div className="inline-note" role="status">{message}</div>}

          <div className="detail-actions">
            {user ? (
              <>
                {ready && (
                  <button type="button" className="btn btn-primary btn-large" onClick={pickup} disabled={busy}>
                    {busy ? 'Collecting…' : 'Collect my reserved copy'}
                  </button>
                )}
                {!ready && book.available > 0 && (
                  <button type="button" className="btn btn-primary btn-large" onClick={() => setConfirmBorrow(true)} disabled={busy}>
                    Borrow this book
                  </button>
                )}
                {!ready && book.available === 0 && !queued && (
                  <button type="button" className="btn btn-primary btn-large" onClick={reserve} disabled={busy}>
                    {busy ? 'Joining…' : 'Join the reservation queue'}
                  </button>
                )}
                {queued && <p className="inline-note">You are in the queue for this book. See <Link to="/shelf">my shelf</Link> for your position.</p>}
                {ready && book.myReservation.expiresAt && (
                  <p className="inline-note">Pickup window ends {fmtDate(book.myReservation.expiresAt)} — after that the next reader is promoted.</p>
                )}
              </>
            ) : (
              <button type="button" className="btn btn-primary btn-large" onClick={() => navigate('/auth')}>Sign in to borrow</button>
            )}
            {user && user.role === 'librarian' && (
              <button type="button" className="btn btn-danger" onClick={() => setConfirmRemove(true)} disabled={busy}>
                Remove this title
              </button>
            )}
          </div>

          <h2>Copies</h2>
          <ul className="copy-list">
            {book.copies.map((c) => (
              <li key={c._id}>
                <span className="copy-code">{c.code}</span>
                <span className="copy-condition">{c.condition}</span>
                <span className={`copy-status copy-status--${c.status}`}>
                  {c.status === 'available' ? 'On the shelf' : c.status === 'on-loan' ? 'On loan' : c.status === 'reserved' ? 'Held for a reservation' : 'In maintenance'}
                </span>
              </li>
            ))}
          </ul>

          {book.queue.length > 0 && (
            <>
              <h2>The queue</h2>
              <ol className="queue-list">
                {book.queue.map((r, i) => (
                  <li key={r.id}>
                    <span className="queue-pos">#{i + 1}</span> {r.name}
                    {r.status === 'ready' && <span className="queue-ready"> · ready for pickup</span>}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>

      <Dialog open={confirmRemove} onClose={() => setConfirmRemove(false)} title={`Remove “${book.title}”?`}>
        <p>This deletes the title, its copies and its waiting queue. Copies still on loan block removal.</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmRemove(false)}>Keep it</button>
          <button type="button" className="btn btn-danger" onClick={removeBook} disabled={busy}>{busy ? 'Removing…' : 'Remove it'}</button>
        </div>
      </Dialog>

      <Dialog open={confirmBorrow} onClose={() => setConfirmBorrow(false)} title={`Borrow “${book.title}”?`}>
        <p>Borrowing is for <strong>14 days</strong>, due {fmtDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000))}.
        A 2-day grace window follows; after that the fine is ₹5 a day, capped at ₹500.</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmBorrow(false)}>Not yet</button>
          <button type="button" className="btn btn-primary" onClick={borrow} disabled={busy}>{busy ? 'Borrowing…' : 'Borrow it'}</button>
        </div>
      </Dialog>
    </div>
  );
}
