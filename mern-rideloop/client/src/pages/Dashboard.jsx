import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { dashboardApi, inr, fmtDate, fmtTime, STATUS_LABELS } from '../api.js';

export default function Dashboard({ user, authReady }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.analytics()
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => { setError('The dashboard could not be loaded.'); setLoading(false); });
  }, []);

  if (!authReady) return <div className="page wrap"><p className="loading" role="status">Checking your session…</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (loading) return <div className="page wrap"><p className="loading" role="status">Counting the seats…</p></div>;
  if (error || !data) return <div className="page wrap"><p className="error-box" role="alert">{error}</p></div>;

  const maxRouteBookings = Math.max(1, ...data.byRoute.map((r) => r.bookings));

  return (
    <div className="page wrap">
      <h1>{user.role === 'admin' ? 'RideLoop control desk' : user.role === 'driver' ? 'My rides, today' : 'My dashboard'}</h1>
      <p className="lede">Live numbers from real rides and real bookings — nothing here is invented.</p>

      <div className="stat-strip" role="list">
        <div role="listitem"><strong>{data.counts.rides}</strong><span>rides</span></div>
        <div role="listitem"><strong>{data.counts.bookings}</strong><span>bookings</span></div>
        <div role="listitem"><strong>{data.counts.seatsBooked}</strong><span>seats booked</span></div>
        <div role="listitem"><strong>{inr(data.counts.revenue)}</strong><span>fares</span></div>
        <div role="listitem"><strong>{data.counts.co2Saved} kg</strong><span>CO₂ saved</span></div>
        <div role="listitem"><strong>{data.avgScore}/100</strong><span>average ride score</span></div>
      </div>

      <div className="dash-grid">
        <section className="panel" aria-label="Bookings by route">
          <p className="panel-label">Bookings by route</p>
          {data.byRoute.length === 0 && <p className="muted">No active bookings yet.</p>}
          <ul className="price-bars">
            {data.byRoute.map((r) => (
              <li key={r.name}>
                <span className="bar-label">{r.name}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${(r.bookings / maxRouteBookings) * 100}%` }} /></span>
                <strong>{r.bookings} · {inr(r.revenue)}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Bookings by status">
          <p className="panel-label">Bookings by status</p>
          <ul className="top-list">
            {Object.entries(data.byStatus).map(([status, count]) => (
              <li key={status}><span>{STATUS_LABELS[status]}</span><strong>{count}</strong></li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Top rides">
          <p className="panel-label">Top rides by score</p>
          <ul className="top-list">
            {data.topRides.map((r) => (
              <li key={r.id}><span>{r.name}</span><strong>{r.score}/100</strong></li>
            ))}
          </ul>
        </section>

        <section className="panel dark-panel" aria-label="Green tally">
          <p className="panel-label">Green tally</p>
          <p className="big-number">{data.counts.co2Saved} kg</p>
          <p>CO₂ saved by sharing these seats instead of driving alone — computed from each ride&apos;s per-seat saving and its active bookings.</p>
          <p className="muted">{data.counts.seatsLeft} seats still free across {data.counts.rides} rides.</p>
        </section>

        <section className="panel wide" aria-label="Upcoming rides">
          <p className="panel-label">Upcoming rides</p>
          {data.upcoming.length === 0 && <p className="muted">Nothing on the books — <Link to="/rides">book a seat</Link>.</p>}
          <ul className="top-list">
            {data.upcoming.map((b) => (
              <li key={b.id}><span>{b.route} · {fmtDate(b.date)} {fmtTime(b.departureTime)} · {b.seats} seat{b.seats > 1 ? 's' : ''}</span><strong>{STATUS_LABELS[b.status]} · {inr(b.total)}</strong></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
