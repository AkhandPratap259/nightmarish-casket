import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi, inr, fmtDate, STATUS_LABELS, STATUS_ORDER, NEXT_LABEL } from '../api.js';
import { useAuth } from '../App.jsx';

function BookingCard({ booking, user, onAdvance, onCancel }) {
  const startX = useRef(null);
  const [dragX, setDragX] = useState(0);
  const next = NEXT_LABEL[booking.status];
  // The guide briefs and signs completed; the hiker confirms on-trail.
  const canAdvance = next && (user.role === 'admin'
    || (booking.status === 'briefed' && user.role === 'member')
    || (booking.status !== 'briefed' && user.role === 'host'));
  function onPointerDown(e) { if (!canAdvance) return; startX.current = e.clientX; }
  function onPointerMove(e) {
    if (startX.current === null) return;
    setDragX(Math.max(0, Math.min(120, e.clientX - startX.current)));
  }
  function onPointerUp() {
    if (dragX > 70 && canAdvance) onAdvance(booking);
    startX.current = null;
    setDragX(0);
  }
  return (
    <article
      className="booking-card"
      style={{ transform: dragX ? `translateX(${dragX}px)` : undefined }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <span className="chip chip-terrain">{booking.hike?.terrain}</span>
      <h3>{booking.hike?.title}</h3>
      <p className="muted">{booking.hike?.city} · {fmtDate(booking.hike?.startsAt)} · {booking.hike?.distanceKm} km · {inr(booking.totalInr)}</p>
      {booking.note && <p className="booking-note">“{booking.note}”</p>}
      <p className="muted small">{user.role === 'member' ? `Guide: ${booking.hike?.host?.name || '—'}` : `Hiker: ${booking.member?.name || '—'}`}</p>
      <div className="card-actions">
        {canAdvance && <button type="button" className="btn btn-small" onClick={() => onAdvance(booking)}>{next}</button>}
        {next && !canAdvance && <span className="muted small">{booking.status === 'briefed' ? 'Waiting for the hiker to set off' : 'With the guide'}</span>}
        {booking.status !== 'completed' && booking.status !== 'cancelled' && (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => onCancel(booking)}>Cancel</button>
        )}
      </div>
      {canAdvance && <p className="muted small">Swipe right or use the button to advance.</p>}
    </article>
  );
}

export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(() => {
    bookingsApi.list().then((d) => setBookings(d.bookings)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function advance(booking) {
    setError(''); setNotice('');
    try {
      const d = await bookingsApi.advance(booking.id);
      setNotice(`“${booking.hike?.title}” moved to ${STATUS_LABELS[d.status]}.`);
      load();
    } catch (e) { setError(e.message); }
  }
  async function cancel(booking) {
    setError(''); setNotice('');
    try {
      await bookingsApi.cancel(booking.id);
      setNotice('Booking cancelled — the spot is back on the board.');
      load();
    } catch (e) { setError(e.message); }
  }

  const active = bookings.filter((b) => b.status !== 'cancelled');
  const cancelled = bookings.filter((b) => b.status === 'cancelled');

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="eyebrow">Booked → briefed → on trail → completed</p>
      <h1>{user?.role === 'member' ? 'My hikes' : 'Trail pipeline'}</h1>
      {notice && <p className="notice" role="status">{notice}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {active.length === 0 && !error && (
        <div className="empty">
          <h2>No boots on the trail</h2>
          <p>Book a spot and your hike will travel this pipeline.</p>
          <Link to="/hikes" className="btn btn-small">Browse hikes</Link>
        </div>
      )}
      <div className="pipeline">
        {STATUS_ORDER.map((status) => {
          const lane = active.filter((b) => b.status === status);
          return (
            <section key={status} className="lane" aria-label={`${STATUS_LABELS[status]} lane`}>
              <h2 className="lane-head">{STATUS_LABELS[status]} <span className="lane-count">{lane.length}</span></h2>
              {lane.map((b) => <BookingCard key={b.id} booking={b} user={user} onAdvance={advance} onCancel={cancel} />)}
              {lane.length === 0 && <p className="muted small lane-empty">Empty</p>}
            </section>
          );
        })}
      </div>
      {cancelled.length > 0 && (
        <section aria-label="Cancelled bookings">
          <h2>Cancelled</h2>
          <ul className="review-list">
            {cancelled.map((b) => <li key={b.id}>{b.hike?.title} — spot returned</li>)}
          </ul>
        </section>
      )}
    </main>
  );
}
