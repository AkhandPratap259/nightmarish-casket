import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi, fmtDate, inr, NEXT_LABEL, STATUS_LABELS, STATUS_ORDER } from '../api.js';
import { useAuth } from '../App.jsx';

function canAdvance(user, booking) {
  if (!user || !NEXT_LABEL[booking.status]) return false;
  if (booking.status === 'prepared') return String(booking.member?._id || booking.member) === String(user.id);
  return user.role === 'admin' || String(booking.session?.instructor?._id || booking.session?.instructor) === String(user.id);
}

function BookingCard({ booking, user, onAdvance, onCancel }) {
  const startX = useRef(null);
  const [dragX, setDragX] = useState(0);
  const advanceable = canAdvance(user, booking);
  function onPointerDown(e) { if (advanceable) startX.current = e.clientX; }
  function onPointerMove(e) {
    if (startX.current === null) return;
    setDragX(Math.max(0, e.clientX - startX.current));
  }
  function onPointerUp() {
    if (startX.current !== null && dragX > 70) onAdvance(booking);
    startX.current = null; setDragX(0);
  }
  return (
    <article className="booking-card"
      style={dragX ? { transform: `translateX(${dragX}px) rotate(${dragX / 40}deg)` } : undefined}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <span className="tape tape-tl" aria-hidden="true" />
      <h3><Link to={`/sessions/${booking.session?._id}`}>{booking.session?.title}</Link></h3>
      <p className="muted">{booking.session?.script} · {booking.session?.city} · {fmtDate(booking.session?.startsAt)}</p>
      <p className="muted">{user.role === 'member' ? `with ${booking.session?.instructor?.name}` : `member ${booking.member?.name}`} · {inr(booking.totalInr)} · fit {booking.scoreAtBooking}/100</p>
      <div className="card-foot">
        {advanceable && (
          <button type="button" className="btn btn-small" onClick={() => onAdvance(booking)}>{NEXT_LABEL[booking.status]}</button>
        )}
        {booking.status !== 'completed' && booking.status !== 'cancelled' && (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => onCancel(booking)}>Cancel</button>
        )}
      </div>
      {advanceable && <p className="muted swipe-hint">Button, or swipe the card right to advance.</p>}
    </article>
  );
}

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    bookingsApi.list().then((d) => setBookings(d.bookings)).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function advance(booking) {
    setError(''); setNotice('');
    try {
      const d = await bookingsApi.advance(booking._id);
      setNotice(`"${d.booking.session?.title}" moved to ${STATUS_LABELS[d.booking.status]}.`);
      load();
    } catch (e) { setError(e.message); }
  }
  async function cancel(booking) {
    setError(''); setNotice('');
    try {
      const d = await bookingsApi.cancel(booking._id);
      setNotice(`Booking cancelled — the seat is back on the calendar (${d.seatsLeft} left).`);
      load();
    } catch (e) { setError(e.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">{user?.role === 'member' ? 'Your seats' : 'Studio bookings'}</p>
      <h1>Booking pipeline</h1>
      <p className="lede">Booked → prepared → in session → completed. Instructors prepare and complete; members confirm they are at the table. The server guards every step by role.</p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!bookings && !error && <p className="muted">Loading bookings…</p>}
      {bookings && bookings.length === 0 && (
        <div className="empty"><h2>No seats yet</h2><p>The washi is blank. <Link to="/sessions">Browse sessions</Link> and take a seat.</p></div>
      )}
      <div className="pipeline">
        {STATUS_ORDER.map((status) => {
          const lane = (bookings || []).filter((b) => b.status === status);
          return (
            <section key={status} className="lane" aria-label={STATUS_LABELS[status]}>
              <h2>{STATUS_LABELS[status]} <span className="lane-count">{lane.length}</span></h2>
              {lane.map((b) => (
                <BookingCard key={b._id} booking={b} user={user} onAdvance={advance} onCancel={cancel} />
              ))}
              {lane.length === 0 && <p className="muted lane-empty">Nothing here.</p>}
            </section>
          );
        })}
      </div>
      {bookings && bookings.some((b) => b.status === 'cancelled') && (
        <p className="muted">Cancelled bookings: {bookings.filter((b) => b.status === 'cancelled').length} (seats restored).</p>
      )}
    </main>
  );
}
