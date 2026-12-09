import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { bookingsApi, inr, fmtDateTime, STATUS_LABELS, STATUS_ORDER, NEXT_STATUS } from '../api.js';

const LANES = [...STATUS_ORDER, 'cancelled'];

// Kanban pipeline of stays (B10 family): drag a card right to move it on,
// or use the button. Only the site host or an admin can move a stay on.
export default function Bookings({ user, authReady }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [drag, setDrag] = useState({});
  const startRef = useRef({});

  async function load() {
    try {
      const d = await bookingsApi.list();
      setBookings(d.bookings);
      setLoading(false);
    } catch {
      setError('Your bookings could not be loaded.');
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  if (!authReady) return <div className="page wrap"><p className="loading" role="status">Checking your session…</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (loading) return <div className="page wrap"><p className="loading" role="status">Loading your stays…</p></div>;

  const canAdvance = user.role === 'host' || user.role === 'admin';

  async function advance(b) {
    try {
      await bookingsApi.advance(b._id);
      setNotice(`${b.site?.name || 'Stay'} moved to ${STATUS_LABELS[b.status === 'booked' ? 'checked-in' : 'completed']}.`);
      load();
    } catch (e) { setNotice(e.message); }
  }
  async function cancel(b) {
    try {
      await bookingsApi.cancel(b._id);
      setNotice(`Booking at ${b.site?.name || 'the site'} cancelled — the pitch is free again.`);
      load();
    } catch (e) { setNotice(e.message); }
  }
  function onPointerDown(id, e) {
    startRef.current[id] = e.clientX;
    setDrag((d) => ({ ...d, [id]: { x: 0, active: true } }));
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(id, e) {
    if (!drag[id]?.active) return;
    setDrag((d) => ({ ...d, [id]: { x: e.clientX - startRef.current[id], active: true } }));
  }
  function onPointerUp(b) {
    const d = drag[b._id];
    if (!d?.active) return;
    setDrag((prev) => ({ ...prev, [b._id]: { x: 0, active: false } }));
    if (d.x > 90 && canAdvance && NEXT_STATUS[b.status]) advance(b);
  }

  return (
    <div className="page wrap">
      <h1>{user.role === 'host' ? 'Stays at my campsites' : user.role === 'admin' ? 'All bookings' : 'My bookings'}</h1>
      <p className="lede">Drag a card right to move a stay on, or use its button. Cancelling frees the pitch immediately.</p>
      {error && <p className="error-box" role="alert">{error}</p>}
      {notice && <p className="success-box" role="status">{notice}</p>}
      {bookings.length === 0 && (
        <div className="empty-state">
          <h2>No bookings yet</h2>
          <p>Your stays will line up here once you book a pitch under a dark sky.</p>
          <Link className="btn" to="/sites">Find a campsite</Link>
        </div>
      )}
      <div className="kanban">
        {LANES.map((lane) => {
          const cards = bookings.filter((b) => b.status === lane);
          return (
            <section key={lane} className="lane" aria-label={`${STATUS_LABELS[lane]} bookings`}>
              <h2>{STATUS_LABELS[lane]} <span className="lane-count">{cards.length}</span></h2>
              {cards.map((b) => (
                <article
                  key={b._id}
                  className="order-card"
                  style={drag[b._id]?.active ? { transform: `translateX(${drag[b._id].x}px) rotate(${drag[b._id].x / 40}deg)` } : undefined}
                  onPointerDown={(e) => { if (canAdvance && NEXT_STATUS[b.status]) onPointerDown(b._id, e); }}
                  onPointerMove={(e) => onPointerMove(b._id, e)}
                  onPointerUp={() => onPointerUp(b)}
                >
                  <h3><Link to={`/sites/${b.site?._id || ''}`}>{b.site?.name || 'Unknown site'}</Link></h3>
                  <p className="muted">{b.site?.location}, {b.site?.state}</p>
                  <p>Pitch {b.pitchNo} · {fmtDateTime(b.from)} · {b.nights} night{b.nights > 1 ? 's' : ''} · {b.guests} guest{b.guests > 1 ? 's' : ''}</p>
                  <p>Booked by {b.user?.name || '—'} · <strong>{inr(b.total)}</strong></p>
                  <div className="card-actions">
                    {canAdvance && NEXT_STATUS[b.status] && (
                      <button type="button" className="btn small" onClick={() => advance(b)}>Move to {NEXT_STATUS[b.status]}</button>
                    )}
                    {(b.status === 'booked' || b.status === 'checked-in') && (
                      <button type="button" className="btn ghost small" onClick={() => cancel(b)}>Cancel</button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
