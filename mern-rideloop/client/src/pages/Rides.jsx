import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RideGauge from '../components/RideGauge.jsx';
import { ridesApi, inr, fmtDate, fmtTime } from '../api.js';

export default function Rides({ user, authReady }) {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minSeats, setMinSeats] = useState('');
  const [sort, setSort] = useState('score');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ origin: '', destination: '', stops: '', date: '', departureTime: '', seatsTotal: 3, pricePerSeat: 100, vehicle: '', distanceKm: 40, co2PerSeatKg: 6, recurring: 'Weekdays', description: '' });

  async function load(params = {}) {
    setLoading(true);
    try {
      const d = await ridesApi.list(params);
      setRides(d.rides);
      setLoading(false);
    } catch {
      setError('The rides could not be loaded.');
      setLoading(false);
    }
  }
  useEffect(() => { load({ sort: 'score' }); }, []);

  function applyFilters(e) {
    e.preventDefault();
    load({ from, to, date, maxPrice, minSeats, sort });
  }
  function clearFilters() {
    setFrom(''); setTo(''); setDate(''); setMaxPrice(''); setMinSeats(''); setSort('score');
    load({ sort: 'score' });
  }
  async function offerRide(e) {
    e.preventDefault();
    setNotice('');
    try {
      const d = await ridesApi.create({
        ...form,
        stops: form.stops.split(',').map((s) => s.trim()).filter(Boolean),
        seatsTotal: Number(form.seatsTotal),
        pricePerSeat: Number(form.pricePerSeat),
        distanceKm: Number(form.distanceKm),
        co2PerSeatKg: Number(form.co2PerSeatKg)
      });
      setNotice(`Ride listed: ${d.ride.origin} → ${d.ride.destination} at ${d.ride.departureTime}.`);
      setShowForm(false);
      load({ sort: 'score' });
    } catch (err) {
      setNotice(err.message);
    }
  }

  const canOffer = authReady && user && (user.role === 'driver' || user.role === 'admin');

  return (
    <div className="page wrap">
      <h1>Find a ride</h1>
      <p className="lede">Every ride carries its score and the maths behind it. Filter by your route, pick a seat, hold to book.</p>
      {notice && <p className="success-box" role="status">{notice}</p>}
      <form className="filters" onSubmit={applyFilters}>
        <label>From<input type="text" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Unnao" /></label>
        <label>To<input type="text" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Lucknow" /></label>
        <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Max fare (₹)<input type="number" min="0" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="200" /></label>
        <label>Min seats<input type="number" min="1" max="8" value={minSeats} onChange={(e) => setMinSeats(e.target.value)} placeholder="1" /></label>
        <label>Sort
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="score">Best score first</option>
            <option value="price-asc">Cheapest first</option>
            <option value="price-desc">Priciest first</option>
            <option value="earliest">Earliest departure</option>
          </select>
        </label>
        <button type="submit" className="btn primary">Search rides</button>
        <button type="button" className="btn ghost" onClick={clearFilters}>Clear</button>
      </form>

      {canOffer && (
        <div className="offer-box">
          <button type="button" className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Close the form' : 'Offer a ride'}</button>
          {showForm && (
            <form className="offer-form" onSubmit={offerRide}>
              <label>From<input type="text" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} required /></label>
              <label>To<input type="text" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} required /></label>
              <label>Stops (comma separated)<input type="text" value={form.stops} onChange={(e) => setForm({ ...form, stops: e.target.value })} placeholder="Shuklaganj, Bani" /></label>
              <label>Date<input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></label>
              <label>Departure<input type="time" value={form.departureTime} onChange={(e) => setForm({ ...form, departureTime: e.target.value })} required /></label>
              <label>Seats<input type="number" min="1" max="8" value={form.seatsTotal} onChange={(e) => setForm({ ...form, seatsTotal: e.target.value })} required /></label>
              <label>Fare per seat (₹)<input type="number" min="0" value={form.pricePerSeat} onChange={(e) => setForm({ ...form, pricePerSeat: e.target.value })} required /></label>
              <label>Vehicle<input type="text" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} placeholder="Maruti Swift · UP32 AB 1234" required /></label>
              <label>Distance (km)<input type="number" min="0" value={form.distanceKm} onChange={(e) => setForm({ ...form, distanceKm: e.target.value })} required /></label>
              <label>CO₂ saved / seat (kg)<input type="number" min="0" step="0.1" value={form.co2PerSeatKg} onChange={(e) => setForm({ ...form, co2PerSeatKg: e.target.value })} required /></label>
              <label>Recurring
                <select value={form.recurring} onChange={(e) => setForm({ ...form, recurring: e.target.value })}>
                  <option>Weekdays</option>
                  <option>Weekends</option>
                  <option>Daily</option>
                  <option>One-off</option>
                </select>
              </label>
              <label className="wide">About this ride<input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Pickup points, drops, luggage space…" /></label>
              <button type="submit" className="btn primary wide">List this ride</button>
            </form>
          )}
        </div>
      )}

      {loading && <p className="loading" role="status">Loading rides…</p>}
      {error && <p className="error-box" role="alert">{error}</p>}
      {!loading && rides.length === 0 && (
        <div className="empty-state">
          <h2>No rides on that route yet</h2>
          <p>Try a different date or a wider fare — or offer the ride yourself.</p>
          <button type="button" className="btn" onClick={clearFilters}>Show all rides</button>
        </div>
      )}
      <div className="ride-grid">
        {rides.map((ride) => (
          <article key={ride._id} className="ride-card">
            <div className="ride-card-head">
              <h3><Link to={`/rides/${ride._id}`}>{ride.origin} → {ride.destination}</Link></h3>
              <span className="seat-chip">{ride.seatsLeft} seat{ride.seatsLeft === 1 ? '' : 's'} left</span>
            </div>
            <p className="muted">{fmtDate(ride.date)} · {fmtTime(ride.departureTime)} · {ride.distanceKm} km · {ride.recurring}</p>
            <p>{ride.description}</p>
            <p className="muted">Driver: {ride.driver?.name || '—'} · {ride.vehicle}</p>
            <RideGauge score={ride.rideScore} compact />
            <p className="ride-price">{inr(ride.pricePerSeat)} <small>/ seat · {ride.stops.length ? `via ${ride.stops.join(', ')}` : 'non-stop'}</small></p>
            <Link className="btn small" to={`/rides/${ride._id}`}>See seats &amp; book</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
