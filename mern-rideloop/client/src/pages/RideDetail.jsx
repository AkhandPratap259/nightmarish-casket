import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import HoldButton from '../components/HoldButton.jsx';
import RideGauge from '../components/RideGauge.jsx';
import { ridesApi, bookingsApi, reviewsApi, inr, fmtDate, fmtTime } from '../api.js';

export default function RideDetail({ user, authReady }) {
  const { id } = useParams();
  const [ride, setRide] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showBook, setShowBook] = useState(false);
  const [seats, setSeats] = useState(1);
  const [pickup, setPickup] = useState('');
  const [booking, setBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const bookBtnRef = useRef(null);

  async function load() {
    try {
      const d = await ridesApi.get(id);
      setRide(d.ride);
      setReviews(d.reviews);
      setLoading(false);
    } catch {
      setError('That ride could not be found.');
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, [id]);

  if (loading) return <div className="page wrap"><p className="loading" role="status">Loading the ride…</p></div>;
  if (error || !ride) return <div className="page wrap"><p className="error-box" role="alert">{error || 'Ride not found.'}</p><Link className="btn" to="/rides">Back to rides</Link></div>;

  const isDriver = user && ride.driver && ride.driver._id === user.id;
  const isAdmin = user && user.role === 'admin';
  const canBook = authReady && user && !isDriver && ride.status === 'open' && ride.seatsLeft > 0;
  const seatPills = Array.from({ length: ride.seatsTotal }, (_, i) => i < ride.seatsLeft);

  async function confirmBooking() {
    try {
      const d = await bookingsApi.create({ rideId: ride._id, seats, pickupPoint: pickup });
      setBooking(d.booking);
      setShowBook(false);
      setNotice(`Booked! ${d.booking.seats} seat${d.booking.seats === 1 ? '' : 's'} on ${ride.origin} → ${ride.destination}, ${fmtDate(ride.date)} at ${fmtTime(ride.departureTime)} — ${inr(d.booking.total)}.`);
      load();
    } catch (err) {
      setNotice(err.message);
      setShowBook(false);
    }
  }
  async function submitReview(e) {
    e.preventDefault();
    try {
      await reviewsApi.create({ rideId: ride._id, rating: Number(rating), comment });
      setNotice('Thanks — your review is in, and the ride score has moved.');
      setComment('');
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }
  async function cancelRide() {
    try {
      await ridesApi.cancel(ride._id);
      setNotice('Ride cancelled.');
      load();
    } catch (err) {
      setNotice(err.message);
    }
  }

  return (
    <div className="page wrap detail-page">
      <p className="crumb"><Link to="/rides">← All rides</Link></p>
      <h1>{ride.origin} → {ride.destination}</h1>
      <p className="lede">{fmtDate(ride.date)} · departs {fmtTime(ride.departureTime)} · {ride.distanceKm} km · {ride.recurring} · {ride.vehicle}</p>
      {notice && <p className="success-box" role="status">{notice}</p>}
      {booking && (
        <div className="success-box" role="status">
          Booked — {booking.seats} seat{booking.seats === 1 ? '' : 's'}, {inr(booking.total)}. <Link to="/bookings">See it in My rides</Link>
        </div>
      )}

      <div className="detail-grid">
        <section className="panel detail-main">
          <p className="panel-label">The ride</p>
          <p>{ride.description || 'No notes from the driver.'}</p>
          <p><strong>Route:</strong> {ride.origin}{ride.stops.length ? ` → ${ride.stops.join(' → ')}` : ''} → {ride.destination}</p>
          <p><strong>Driver:</strong> {ride.driver?.name || '—'}{ride.driver?.homeBase ? ` · from ${ride.driver.homeBase}` : ''}</p>
          <div className="seat-map" aria-label={`${ride.seatsLeft} of ${ride.seatsTotal} seats free`}>
            {seatPills.map((free, i) => (
              <span key={i} className={`seat-pill ${free ? 'free' : 'taken'}`} title={free ? 'Seat free' : 'Seat taken'}>{free ? '○' : '●'}</span>
            ))}
            <span className="seat-count">{ride.seatsLeft} of {ride.seatsTotal} seats free</span>
          </div>
          <p className="muted">Each seat saves about {ride.co2PerSeatKg.toFixed(1)} kg of CO₂ versus driving alone.</p>
          {canBook && (
            <button type="button" className="btn primary" ref={bookBtnRef} onClick={() => setShowBook(true)}>Book a seat</button>
          )}
          {!user && authReady && <p><Link className="btn" to="/login">Sign in to book a seat</Link></p>}
          {user && isDriver && <p className="muted">This is your ride — you cannot book a seat on it.</p>}
          {ride.seatsLeft === 0 && <p className="error-text" role="status">This ride is full.</p>}
          {(isDriver || isAdmin) && ride.status === 'open' && (
            <button type="button" className="btn ghost small" onClick={cancelRide}>Cancel this ride</button>
          )}
          {ride.status === 'cancelled' && <p className="error-text" role="status">This ride was cancelled.</p>}
        </section>

        <aside className="panel dark-panel detail-score">
          <RideGauge score={ride.rideScore} />
        </aside>
      </div>

      <section className="reviews" aria-label="Reviews of this ride">
        <h2>What riders said ({reviews.length})</h2>
        {reviews.length === 0 && <p className="muted">No reviews yet — be the first after your ride.</p>}
        <ul className="review-list">
          {reviews.map((r) => (
            <li key={r._id}>
              <strong>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</strong> — {r.comment || 'No comment.'}
              <span className="muted"> · {r.user?.name || 'A rider'}</span>
            </li>
          ))}
        </ul>
        {user && (
          <form className="review-form" onSubmit={submitReview}>
            <label>Your rating
              <select value={rating} onChange={(e) => setRating(e.target.value)}>
                <option value="5">5 — brilliant</option>
                <option value="4">4 — good</option>
                <option value="3">3 — fine</option>
                <option value="2">2 — poor</option>
                <option value="1">1 — bad</option>
              </select>
            </label>
            <label>Comment<input type="text" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the ride?" maxLength="500" /></label>
            <button type="submit" className="btn small">Leave a review</button>
          </form>
        )}
      </section>

      {showBook && (
        <Modal title={`Book seats — ${ride.origin} → ${ride.destination}`} onClose={() => setShowBook(false)}>
          <p>{fmtDate(ride.date)} · {fmtTime(ride.departureTime)} · {inr(ride.pricePerSeat)} a seat · {ride.seatsLeft} left</p>
          <label>Seats
            <select value={seats} onChange={(e) => setSeats(Number(e.target.value))}>
              {Array.from({ length: Math.min(ride.seatsLeft, 8) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} seat{n === 1 ? '' : 's'}</option>)}
            </select>
          </label>
          <label>Pickup point<input type="text" value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder={ride.origin} /></label>
          <p><strong>Total: {inr(ride.pricePerSeat * seats)}</strong></p>
          <HoldButton onConfirm={confirmBooking}>Hold to confirm booking</HoldButton>
          <p className="muted"><small>Press and hold the button to confirm. Keyboard: focus the button and hold Enter or Space.</small></p>
        </Modal>
      )}
    </div>
  );
}
