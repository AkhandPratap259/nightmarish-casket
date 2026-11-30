import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import BookArt from '../components/BookArt.jsx';
import Dialog from '../components/Dialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function daysLeft(dueAt) {
  return Math.ceil((new Date(dueAt) - new Date()) / (24 * 60 * 60 * 1000));
}

export default function Dashboard() {
  const { user, celebrate } = useAuth();
  const [data, setData] = useState(null);
  const [seals, setSeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [returning, setReturning] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  function load() {
    setLoading(true);
    Promise.all([api.memberDashboard(), api.mySeals()])
      .then(([d, s]) => { setData(d); setSeals(s); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  if (!user) return <Navigate to="/auth" replace />;

  async function returnBook(loan) {
    setBusy(true);
    setMessage('');
    try {
      const res = await api.returnLoan(loan._id);
      setReturning(null);
      setMessage(res.fine > 0
        ? `Returned ${loan.book.title} — fine ₹${res.fine} (after the 2-day grace window).`
        : `Returned ${loan.book.title} — thank you, no fine.`);
      if (res.newSeals && res.newSeals.length) celebrate(`New seal earned: ${res.newSeals.join(', ')}`);
      if (res.promoted) setMessage((m) => `${m} The next reader in the queue has been given a 48-hour pickup window.`);
      load();
    } catch (e) {
      setMessage(e.message);
    } finally { setBusy(false); }
  }

  async function cancelReservation(id) {
    setBusy(true);
    try {
      await api.cancelReservation(id);
      setMessage('Reservation cancelled.');
      load();
    } catch (e) { setMessage(e.message); } finally { setBusy(false); }
  }

  return (
    <div className="page page-shelf">
      <div className="page-head">
        <h1>My shelf</h1>
        <p className="page-sub">Your loans, your queue, your seals — everything the engine knows about you.</p>
      </div>

      {message && <div className="inline-note" role="status">{message}</div>}
      {loading && <div className="skeleton-grid" aria-label="Loading shelf"><div className="skeleton-card" /><div className="skeleton-card" /><div className="skeleton-card" /></div>}
      {error && <div className="error-state" role="alert">Could not load your shelf: {error}</div>}

      {data && (
        <>
          <div className="stat-strip" role="list">
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.activeLoans}</span><span className="stat-label">On loan</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.overdue}</span><span className="stat-label">Overdue</span></div>
            <div className="stat" role="listitem"><span className="stat-num">₹{data.stats.finesDue}</span><span className="stat-label">Fines due</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.returnedCount}</span><span className="stat-label">Returned</span></div>
            <div className="stat" role="listitem"><span className="stat-num">{data.stats.sealsEarned}/{data.stats.sealsTotal}</span><span className="stat-label">Seals earned</span></div>
          </div>

          <section>
            <h2>On loan now</h2>
            {data.activeLoans.length === 0 && data.overdue.length === 0 ? (
              <div className="empty-state">
                <p className="empty-mark">—</p>
                <p>Nothing on loan. <Link to="/catalogue">Find a book</Link> and stamp your first seal.</p>
              </div>
            ) : (
              <div className="loan-list">
                {[...data.overdue, ...data.activeLoans].map((loan) => {
                  const left = daysLeft(loan.dueAt);
                  return (
                    <article key={loan._id} className={`loan-card ${loan.status === 'overdue' ? 'loan-card--overdue' : ''}`}>
                      <BookArt book={loan.book} />
                      <div className="loan-body">
                        <h3><Link to={`/books/${loan.book._id}`}>{loan.book.title}</Link></h3>
                        <p className="book-meta">{loan.book.author} · copy {loan.copy.code}</p>
                        <p className="loan-due">
                          {loan.status === 'overdue'
                            ? <>Overdue by {Math.abs(left)} {Math.abs(left) === 1 ? 'day' : 'days'} — fine so far ₹{loan.fine}</>
                            : <>Due {fmtDate(loan.dueAt)} · {left} {left === 1 ? 'day' : 'days'} left</>}
                        </p>
                        <button type="button" className="btn btn-primary" onClick={() => setReturning(loan)} disabled={busy}>Return this book</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {data.reservations.length > 0 && (
            <section>
              <h2>Waiting in the queue</h2>
              <ul className="reservation-list">
                {data.reservations.map((r) => (
                  <li key={r._id}>
                    <BookArt book={r.book} />
                    <div>
                      <h3><Link to={`/books/${r.book._id}`}>{r.book.title}</Link></h3>
                      <p>{r.status === 'ready'
                        ? <>Ready for pickup — collect within 48 hours (until {fmtDate(r.expiresAt)}).</>
                        : <>Position in the queue — waiting for a copy to come back.</>}</p>
                      {r.status === 'ready'
                        ? <Link className="btn btn-primary" to={`/books/${r.book._id}`}>Collect it</Link>
                        : <button type="button" className="btn btn-ghost" onClick={() => cancelReservation(r._id)} disabled={busy}>Leave the queue</button>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2>Your seals</h2>
            <div className="seal-row">
              {seals.map((s) => (
                <div key={s.id} className={s.earned ? 'seal-preview seal-preview--earned' : 'seal-preview seal-preview--locked'}>
                  <span className="seal-stamp" aria-hidden="true">{s.kanji}</span>
                  <h3>{s.name}</h3>
                  <p>{s.text}</p>
                  <p className="seal-state">{s.earned ? `Stamped ${fmtDate(s.awardedAt)}` : 'Not yet earned'}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2>Your borrowing story</h2>
            {data.timeline.length === 0 ? (
              <div className="empty-state"><p className="empty-mark">—</p><p>No borrowing history yet.</p></div>
            ) : (
              <ol className="timeline-spine timeline-spine--compact">
                {data.timeline.map((e, i) => (
                  <li key={i} className="spine-item">
                    <span className={`spine-dot spine-dot--${e.kind}`} aria-hidden="true">
                      {e.kind === 'seal' ? '印' : e.kind === 'returned' ? '返' : e.kind === 'reserved' ? '予' : '借'}
                    </span>
                    <div className="spine-card">
                      <p className="spine-date">{fmtDate(e.at)}</p>
                      <p>{e.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}

      <Dialog open={!!returning} onClose={() => setReturning(null)} title={returning ? `Return “${returning.book.title}”?` : ''}>
        {returning && (
          <>
            <p>Borrowed {fmtDate(returning.borrowedAt)} · due {fmtDate(returning.dueAt)}.</p>
            {returning.status === 'overdue' && <p>The fine so far is ₹{returning.fine} — it stops growing the moment you return it.</p>}
            <div className="dialog-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setReturning(null)}>Keep it for now</button>
              <button type="button" className="btn btn-primary" onClick={() => returnBook(returning)} disabled={busy}>{busy ? 'Returning…' : 'Return it'}</button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
