import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { dashboardApi, fmtDate, fmtHour, sportLabel } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Dashboard() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [feed, setFeed] = useState([]);
  useEffect(() => { if (ready && !user) navigate('/login'); }, [ready, user, navigate]);
  useEffect(() => {
    if (user) dashboardApi.analytics().then(setData).catch(() => setError('Dashboard could not be loaded.'));
  }, [user]);
  useEffect(() => {
    const socket = io('/', { path: '/socket.io' });
    socket.emit('join');
    const push = (text) => setFeed((f) => [{ time: new Date().toLocaleTimeString('en-GB'), text }, ...f].slice(0, 8));
    socket.on('booking:created', (b) => push(`Booked — ${b.court}, ${b.date} ${fmtHour(b.startHour)}`));
    socket.on('booking:cancelled', () => push('A booking was cancelled — its slot is free again'));
    socket.on('game:created', (g) => push(`New game — ${g.title} (${sportLabel(g.sport)})`));
    socket.on('game:joined', (g) => push(`A player joined a game (${g.players} in now)`));
    socket.on('team:updated', (t) => push(`Team updated — ${t.name}`));
    socket.on('court:created', (c) => push(`New court listed — ${c.name}`));
    return () => socket.disconnect();
  }, []);
  if (!user) return null;
  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900 }}>The desk</h1>
        <p style={{ maxWidth: 640 }}>Live figures for {user.name} ({user.role}). Everything here is computed from the real bookings, games and players — no made-up numbers.</p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {data && (
          <>
            <div className="stat-strip">
              <div className="stat"><strong>{data.courts}</strong><span>Courts</span></div>
              <div className="stat"><strong>{data.confirmedBookings}</strong><span>Confirmed bookings</span></div>
              <div className="stat"><strong>₹{data.revenue}</strong><span>Booking revenue</span></div>
              <div className="stat"><strong>{data.openGames}</strong><span>Open games</span></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }} className="builder-grid">
              <section className="card" aria-labelledby="sport-h">
                <h2 id="sport-h" style={{ fontSize: 24 }}>Courts by sport</h2>
                <ul className="feed">
                  {Object.entries(data.bySport).map(([s, n]) => <li key={s}>{sportLabel(s)} — <strong>{n}</strong> court{n === 1 ? '' : 's'}</li>)}
                </ul>
                <h2 style={{ fontSize: 24, marginTop: 20 }}>Leaderboard — most games</h2>
                <ul className="feed">
                  {data.leaderboard.map((u, i) => <li key={u.id}><strong>{i + 1}.</strong> {u.name} · {u.games} games · {u.bookings} bookings · skill {u.skill}</li>)}
                </ul>
              </section>
              <section className="card" aria-labelledby="live-h">
                <h2 id="live-h" style={{ fontSize: 24 }}>Live feed</h2>
                {feed.length ? (
                  <ul className="feed">{feed.map((f, i) => <li key={i}><time>{f.time}</time>{f.text}</li>)}</ul>
                ) : (
                  <p className="drop-hint">Nothing yet this visit — book a court or join a game and watch it land here.</p>
                )}
                <h2 style={{ fontSize: 24, marginTop: 20 }}>Coming up</h2>
                <ul className="feed">
                  {data.upcoming.map((g) => <li key={g.id}><Link to={`/games/${g.id}`}>{g.title}</Link> — {g.court} · {fmtDate(g.date)} {fmtHour(g.startHour)} · {g.players}/{g.maxPlayers}</li>)}
                  {!data.upcoming.length && <li>No games scheduled.</li>}
                </ul>
                <h2 style={{ fontSize: 24, marginTop: 20 }}>Recent bookings</h2>
                <ul className="feed">
                  {data.recent.map((b) => <li key={b.id}>{b.court} — {b.user} · {fmtDate(b.date)} {fmtHour(b.startHour)} · {b.status}</li>)}
                </ul>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
