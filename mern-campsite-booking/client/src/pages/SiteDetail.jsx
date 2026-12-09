import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import SkyGauge from '../components/SkyGauge.jsx';
import Modal from '../components/Modal.jsx';
import HoldButton from '../components/HoldButton.jsx';
import MoonIcon from '../components/MoonIcon.jsx';
import { sitesApi, bookingsApi, reviewsApi, inr, fmtDate } from '../api.js';

function defaultDate(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export default function SiteDetail({ user, authReady }) {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [from, setFrom] = useState(defaultDate(7));
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const [avail, setAvail] = useState(null);
  const [availError, setAvailError] = useState('');
  const [booking, setBooking] = useState(null);
  const [bookError, setBookError] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    sitesApi.get(id)
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => { setError('That campsite could not be found.'); setLoading(false); });
  }, [id]);

  useEffect(() => {
    if (!data) return;
    sitesApi.availability(id, from, nights)
      .then((d) => { setAvail(d); setAvailError(''); })
      .catch((e) => { setAvail(null); setAvailError(e.message); });
  }, [id, data, from, nights]);

  async function confirmBooking() {
    setBookError('');
    try {
      const d = await bookingsApi.create({ siteId: id, from, nights, guests });
      setBooking(d.booking);
      setModalOpen(false);
      const fresh = await sitesApi.get(id);
      setData(fresh);
    } catch (e) {
      setBookError(e.message);
    }
  }

  async function submitReview(e) {
    e.preventDefault();
    setReviewMsg('');
    try {
      await reviewsApi.create({ siteId: id, rating: reviewRating, comment: reviewText });
      setReviewMsg('Review saved — thank you.');
      setReviewText('');
      const fresh = await sitesApi.get(id);
      setData(fresh);
    } catch (err) {
      setReviewMsg(err.message);
    }
  }

  if (loading) return <div className="page wrap"><p className="loading" role="status">Scanning the night sky…</p></div>;
  if (error || !data) return <div className="page wrap"><div className="empty-state"><h1>Campsite not found</h1><p>{error}</p><Link className="btn" to="/sites">Back to the campsites</Link></div></div>;

  const { site, reviews, availability, } = data;
  const total = site.pricePerNight * nights;

  return (
    <div className="page wrap site-detail">
      <p className="crumb"><Link to="/sites">← All campsites</Link></p>
      <div className="detail-grid">
        <div className="detail-main">
          <h1>{site.name}</h1>
          <p className="lede">{site.location}, {site.state} · {site.elevationM.toLocaleString('en-IN')} m above sea level · {site.distanceFromCityKm} km from the nearest city</p>
          <p>{site.description}</p>
          <p className="muted">Hosted by {site.host?.name || 'StarCamp host'} · ★ {site.ratingAvg || 'No ratings yet'} ({site.ratingCount} review{site.ratingCount === 1 ? '' : 's'}) · {site.pitches} pitches</p>
          <div className="amenities">
            {site.amenities.map((a) => <span key={a} className="tag">{a}</span>)}
          </div>

          <h2>Availability — next 14 nights</h2>
          <ul className="avail-strip">
            {availability.map((day) => (
              <li key={day.date} className={day.free === 0 ? 'full' : day.free <= 1 ? 'low' : ''}>
                <span className="avail-date">{fmtDate(day.date)}</span>
                <strong>{day.free === 0 ? 'Full' : `${day.free} free`}</strong>
              </li>
            ))}
          </ul>

          <h2>What campers say</h2>
          {reviews.length === 0 && <p className="muted">No reviews yet — be the first to camp under this sky.</p>}
          <ul className="reviews">
            {reviews.map((r) => (
              <li key={r._id}>
                <strong>{r.user?.name || 'Camper'}</strong> · {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                {r.comment && <p>{r.comment}</p>}
              </li>
            ))}
          </ul>
          {user && (
            <form className="review-form" onSubmit={submitReview}>
              <h3>Leave a review</h3>
              <label>
                Rating
                <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
                </select>
              </label>
              <label>
                Your night under this sky
                <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} rows="3" maxLength="500" placeholder="How dark was it, really?" />
              </label>
              <button type="submit" className="btn">Post review</button>
              {reviewMsg && <p className="notice" role="status">{reviewMsg}</p>}
            </form>
          )}
        </div>

        <aside className="detail-side">
          <div className="panel score-side">
            <SkyGauge sky={site.sky} />
            <div className="moon-mini">
              <MoonIcon phase={site.moonTonight.phase} size={52} label={`Moon tonight: ${site.moonTonight.name}`} />
              <p><strong>{site.moonTonight.name}</strong><br /><span className="muted">{Math.round(site.moonTonight.illumination * 100)}% illuminated</span></p>
            </div>
          </div>
          <div className="panel book-panel">
            <p className="panel-label">Book a pitch</p>
            <p className="site-price big">{inr(site.pricePerNight)} <small>/ night</small></p>
            {booking ? (
              <div className="success-box" role="status">
                <strong>Booked!</strong> Pitch {booking.pitchNo} at {site.name}, {fmtDate(booking.from)} for {booking.nights} night{booking.nights > 1 ? 's' : ''} — {inr(booking.total)}.
                <p><Link to="/bookings">See my bookings →</Link></p>
              </div>
            ) : (
              <>
                <label>
                  Arrival date
                  <input type="date" value={from} min={defaultDate(0)} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <div className="form-row">
                  <label>
                    Nights
                    <input type="number" min="1" max="14" value={nights} onChange={(e) => setNights(Math.max(1, Math.min(14, Number(e.target.value) || 1)))} />
                  </label>
                  <label>
                    Guests
                    <input type="number" min="1" max="8" value={guests} onChange={(e) => setGuests(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} />
                  </label>
                </div>
                {avail && <p className={avail.freePitches === 0 ? 'error-text' : 'notice'}>{avail.freePitches === 0 ? 'No pitch is free for those nights — try different dates.' : `${avail.freePitches} of ${avail.pitches} pitches free · total ${inr(total)}`}</p>}
                {availError && <p className="error-text">{availError}</p>}
                {!authReady ? (
                  <p className="notice">Checking your session…</p>
                ) : user ? (
                  <button type="button" className="btn primary block" disabled={!avail || avail.freePitches === 0} onClick={() => { setBookError(''); setModalOpen(true); }}>
                    Book this pitch
                  </button>
                ) : (
                  <p className="notice"><Link to="/login">Sign in</Link> to book a pitch — or use a demo login.</p>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {modalOpen && (
        <Modal title={`Book ${site.name}`} onClose={() => setModalOpen(false)}>
          <p>{fmtDate(from)} · {nights} night{nights > 1 ? 's' : ''} · {guests} guest{guests > 1 ? 's' : ''}</p>
          <p className="site-price big">Total {inr(total)}</p>
          <p className="muted">Your pitch is claimed atomically — if another camper takes the last free pitch a moment before you, you will see a clear message instead of a double booking.</p>
          {bookError && <p className="error-text" role="alert">{bookError}</p>}
          <HoldButton onConfirm={confirmBooking}>Hold to confirm booking</HoldButton>
          <button type="button" className="btn ghost block" onClick={() => setModalOpen(false)}>Not yet</button>
        </Modal>
      )}
    </div>
  );
}
