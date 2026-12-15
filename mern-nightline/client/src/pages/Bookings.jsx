import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtTime, inr, NEXT_LABEL, STATUS_LABELS, STATUS_ORDER } from '../api.js';
import { useAuth } from '../App.jsx';

// Pipeline lanes booked -> checked-in -> boarded -> arrived. Advance by
// button or by swiping/dragging a card right (>70px). Role guards are
// enforced by the API; the UI only offers the step your role owns.
export default function Bookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const dragX = useRef(null);

  const load = useCallback(() => {
    bookingsApi.list()
      .then((d) => { setBookings(d.bookings); setState('ready'); })
      .catch((e) => { setError(e.message); setState('error'); });
  }, []);
  useEffect(() => { load(); }, [load]);

  function canAdvance(b) {
    if (!NEXT_LABEL[b.status]) return false;
    if (user.role === 'admin') return true;
    if (b.status === 'booked') return String(b.member?._id || b.member) === String(user.id);
    return String(b.departure?.conductor?._id || b.departure?.conductor) === String(user.id);
  }
  async function advance(b) {
    try {
      const d = await bookingsApi.advance(b._id);
      setNotice(`"${b.departure.title}" moved to ${STATUS_LABELS[d.booking.status]}.`);
      load();
    } catch (e) { setNotice(e.message); }
  }
  async function cancel(b) {
    try {
      const d = await bookingsApi.cancel(b._id);
      setNotice(`Booking cancelled — berth restored (${d.berthsLeft} left).`);
      load();
    } catch (e) { setNotice(e.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker mono">THE PLATFORM LEDGER</p>
      <h1>{user.role === 'member' ? 'My berths' : user.role === 'conductor' ? 'Berths on my departures' : 'All berths'}</h1>
      <p className="lede">
        Booked → checked in → boarded → arrived. Members check in; the conductor boards
        and marks arrival. Advance with the button, or swipe a card right.
      </p>
      {notice && <p className="notice" role="status">{notice}</p>}
      {state === 'loading' && <p className="muted mono" role="status">READING THE LEDGER…</p>}
      {state === 'error' && <p className="error-box" role="alert">Could not load bookings: {error}</p>}
      {state === 'ready' && bookings.length === 0 && (
        <div className="empty-box">
          <h2>No berths yet</h2>
          <p>The chart is empty. <Link to="/departures">Browse tonight's departures</Link> and claim one.</p>
        </div>
      )}
      {state === 'ready' && bookings.length > 0 && (
        <div className="lanes">
          {STATUS_ORDER.map((status) => {
            const lane = bookings.filter((b) => b.status === status);
            return (
              <section key={status} className="lane" aria-label={STATUS_LABELS[status]}>
                <h2>{STATUS_LABELS[status]} <span className="lane-count">{lane.length}</span></h2>
                {lane.length === 0 && <p className="muted lane-empty">Nothing here.</p>}
                {lane.map((b) => (
                  <article key={b._id} className="booking-card paper"
                    onPointerDown={(e) => { dragX.current = e.clientX; }}
                    onPointerUp={(e) => {
                      if (dragX.current !== null && e.clientX - dragX.current > 70 && canAdvance(b)) advance(b);
                      dragX.current = null;
                    }}>
                    <h3><Link to={`/departures/${b.departure._id}`}>{b.departure.title}</Link></h3>
                    <p className="route-line">{b.departure.fromCity} → {b.departure.toCity}</p>
                    <p className="muted mono">
                      {fmtDate(b.departure.departsAt)} {fmtTime(b.departure.departsAt)} · {b.departure.coachType}
                      {b.berthType ? ` · ${b.berthType} berth` : ''}
                    </p>
                    <p className="muted">
                      {user.role !== 'member' && <>Passenger {b.member?.name} · </>}
                      Fit at booking {b.scoreAtBooking}/100 · {inr(b.totalInr)}
                    </p>
                    <div className="card-actions">
                      {canAdvance(b) ? (
                        <button type="button" className="btn btn-small" onClick={() => advance(b)}>
                          {NEXT_LABEL[b.status]}
                        </button>
                      ) : NEXT_LABEL[b.status] ? (
                        <span className="muted mono waiting">
                          {b.status === 'booked' ? 'WAITING FOR MEMBER CHECK-IN' : 'WAITING FOR CONDUCTOR'}
                        </span>
                      ) : (
                        <span className="muted mono waiting">JOURNEY COMPLETE</span>
                      )}
                      {b.status !== 'arrived' && (
                        <button type="button" className="btn btn-ghost btn-small" onClick={() => cancel(b)}>
                          Cancel booking
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
      {state === 'ready' && bookings.some((b) => b.status === 'cancelled') && (
        <p className="muted">
          Cancelled: {bookings.filter((b) => b.status === 'cancelled').map((b) => b.departure.title).join(', ')}
        </p>
      )}
    </main>
  );
}
