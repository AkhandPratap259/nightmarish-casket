import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtTime, inr, NEXT_LABEL, STATUS_LABELS, STATUS_ORDER } from '../api.js';
import { useAuth } from '../App.jsx';

// Pipeline lanes: booked -> briefed (member) -> in-review (owning architect)
// -> completed (owning architect). Advance by button or by swipe-dragging a
// card right; the API enforces who may take each step.
function BookingCard({ booking, onAdvance, onCancel }) {
  const startX = useRef(null);
  const [drag, setDrag] = useState(0);
  const session = booking.session || {};
  function onPointerDown(e) { startX.current = e.clientX; }
  function onPointerMove(e) {
    if (startX.current === null) return;
    setDrag(Math.max(0, Math.min(120, e.clientX - startX.current)));
  }
  function onPointerUp() {
    if (drag > 70 && NEXT_LABEL[booking.status]) onAdvance(booking);
    startX.current = null;
    setDrag(0);
  }
  return (
    <article
      className="booking-card glass"
      style={{ transform: drag ? `translateX(${drag}px)` : undefined }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <h3><Link to={`/sessions/${session._id}`}>{session.title}</Link></h3>
      <p className="muted">{session.location}</p>
      <p className="muted mono">{fmtDate(session.startsAt)} · {fmtTime(session.startsAt)} · detail index {session.detailIndex}</p>
      <p className="muted">
        {booking.member?.name} · architect {session.architect?.name} · fit {booking.scoreAtBooking}/100 · {inr(booking.totalInr)}
      </p>
      {booking.note && <p className="muted">“{booking.note}”</p>}
      <div className="card-actions">
        {NEXT_LABEL[booking.status] && (
          <button type="button" className="btn btn-small" onClick={() => onAdvance(booking)}>
            {NEXT_LABEL[booking.status]}
          </button>
        )}
        {booking.status !== 'completed' && booking.status !== 'cancelled' && (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => onCancel(booking)}>
            Cancel booking
          </button>
        )}
      </div>
      {NEXT_LABEL[booking.status] && <p className="muted mono swipe-hint">swipe right to advance →</p>}
    </article>
  );
}

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(() => {
    bookingsApi.list()
      .then((d) => setBookings(d.bookings))
      .catch((e) => { setError(e.message); setBookings([]); });
  }, []);
  useEffect(load, [load]);

  async function advance(booking) {
    setError(''); setNotice('');
    try {
      const d = await bookingsApi.advance(booking._id);
      setNotice(`"${d.booking.session.title}" moved to ${STATUS_LABELS[d.booking.status]}.`);
      load();
    } catch (e) { setError(e.message); }
  }
  async function cancel(booking) {
    setError(''); setNotice('');
    try {
      const d = await bookingsApi.cancel(booking._id);
      setNotice(`Booking cancelled — seat restored (${d.seatsLeft} left).`);
      load();
    } catch (e) { setError(e.message); }
  }

  const visible = (bookings || []).filter((b) => b.status !== 'cancelled');
  const cancelled = (bookings || []).filter((b) => b.status === 'cancelled');
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <h1>My bookings</h1>
      <p className="muted">
        {user?.role === 'architect'
          ? 'Bookings on sessions you lead. Members get briefed; you start the review and mark it completed.'
          : user?.role === 'admin'
            ? 'Every booking on the board.'
            : 'Your bookings, from booked to completed. Get briefed before your review.'}
      </p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!bookings && <p className="muted mono">READING THE DRAWING BOARD…</p>}
      {bookings && visible.length === 0 && (
        <section className="glass panel empty-state">
          <h2>Nothing booked yet</h2>
          <p className="muted">The drawing board is waiting. <Link to="/sessions">Browse sessions</Link> and claim a seat.</p>
        </section>
      )}
      <div className="lanes">
        {STATUS_ORDER.map((status) => {
          const lane = visible.filter((b) => b.status === status);
          return (
            <section key={status} className="lane" aria-label={STATUS_LABELS[status]}>
              <h2>{STATUS_LABELS[status]} <span className="lane-count">{lane.length}</span></h2>
              {lane.map((b) => (
                <BookingCard key={b._id} booking={b} onAdvance={advance} onCancel={cancel} />
              ))}
              {lane.length === 0 && <p className="muted lane-empty">No bookings here.</p>}
            </section>
          );
        })}
      </div>
      {cancelled.length > 0 && (
        <section aria-label="Cancelled bookings">
          <h2>Cancelled <span className="lane-count">{cancelled.length}</span></h2>
          {cancelled.map((b) => (
            <p key={b._id} className="muted">{b.session?.title} — cancelled, seat restored.</p>
          ))}
        </section>
      )}
    </main>
  );
}
