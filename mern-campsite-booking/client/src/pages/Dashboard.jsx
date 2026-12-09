import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import MoonIcon from '../components/MoonIcon.jsx';
import { dashboardApi, inr, fmtDateTime, STATUS_LABELS } from '../api.js';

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
  if (loading) return <div className="page wrap"><p className="loading" role="status">Counting the stars…</p></div>;
  if (error || !data) return <div className="page wrap"><p className="error-box" role="alert">{error}</p></div>;

  const maxSiteBookings = Math.max(1, ...data.bySite.map((s) => s.bookings));

  return (
    <div className="page wrap">
      <h1>{user.role === 'admin' ? 'StarCamp control desk' : user.role === 'host' ? 'My campsites, tonight' : 'My dashboard'}</h1>
      <p className="lede">Live numbers from real bookings and real sky scores — nothing here is invented.</p>

      <div className="stat-strip" role="list">
        <div role="listitem"><strong>{data.counts.sites}</strong><span>campsites</span></div>
        <div role="listitem"><strong>{data.counts.bookings}</strong><span>bookings</span></div>
        <div role="listitem"><strong>{data.counts.activeBookings}</strong><span>active stays</span></div>
        <div role="listitem"><strong>{inr(data.counts.revenue)}</strong><span>revenue</span></div>
        <div role="listitem"><strong>{data.avgScore}/100</strong><span>average sky score</span></div>
      </div>

      <div className="dash-grid">
        <section className="panel" aria-label="Bookings by site">
          <p className="panel-label">Bookings by site</p>
          {data.bySite.length === 0 && <p className="muted">No active bookings yet.</p>}
          <ul className="price-bars">
            {data.bySite.map((s) => (
              <li key={s.name}>
                <span className="bar-label">{s.name}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${(s.bookings / maxSiteBookings) * 100}%` }} /></span>
                <strong>{s.bookings} · {inr(s.revenue)}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Bookings by status">
          <p className="panel-label">Stays by status</p>
          <ul className="top-list">
            {Object.entries(data.byStatus).map(([status, count]) => (
              <li key={status}><span>{STATUS_LABELS[status]}</span><strong>{count}</strong></li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Top skies">
          <p className="panel-label">Top skies tonight</p>
          <ul className="top-list">
            {data.topSkies.map((s) => (
              <li key={s.name}><span>{s.name}</span><strong>{s.score}/100</strong></li>
            ))}
          </ul>
        </section>

        <section className="panel" aria-label="Tonight's moon">
          <p className="panel-label">Tonight&apos;s moon</p>
          <div className="moon-row">
            <MoonIcon phase={data.moonTonight.phase} size={72} label={`Moon tonight: ${data.moonTonight.name}`} />
            <div>
              <h2>{data.moonTonight.name}</h2>
              <p>{Math.round(data.moonTonight.illumination * 100)}% illuminated.</p>
            </div>
          </div>
        </section>

        <section className="panel wide" aria-label="Upcoming stays">
          <p className="panel-label">Upcoming stays</p>
          {data.upcoming.length === 0 && <p className="muted">Nothing on the books — <Link to="/sites">book a pitch</Link>.</p>}
          <ul className="top-list">
            {data.upcoming.map((b) => (
              <li key={b.id}><span>{b.site} · pitch {b.pitchNo} · {fmtDateTime(b.from)} · {b.nights} night{b.nights > 1 ? 's' : ''}</span><strong>{STATUS_LABELS[b.status]} · {inr(b.total)}</strong></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
