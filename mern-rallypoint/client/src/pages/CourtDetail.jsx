import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { courtsApi, bookingsApi, gamesApi, HOURS, fmtHour, fmtDate, sportLabel } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import MagneticButton from '../components/MagneticButton.jsx';
import CourtDiagram from '../components/CourtDiagram.jsx';

const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function CourtDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [court, setCourt] = useState(null);
  const [date, setDate] = useState(tomorrow());
  const [bookedHours, setBookedHours] = useState([]);
  const [hour, setHour] = useState(null);
  const [games, setGames] = useState([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [players, setPlayers] = useState(5);
  useEffect(() => { courtsApi.get(id).then(setCourt).catch(() => setError('Court not found.')); }, [id]);
  useEffect(() => {
    if (!id || !date) return;
    courtsApi.slots(id, date).then((s) => { setBookedHours(s.bookedHours); setHour(null); }).catch(() => setBookedHours([]));
  }, [id, date]);
  useEffect(() => { gamesApi.list({}).then((g) => setGames(g.filter((x) => String(x.court?._id || x.court) === id))).catch(() => {}); }, [id]);
  const confirmBooking = async () => {
    setError(''); setOk('');
    try {
      const b = await bookingsApi.create({ court: id, date, startHour: hour, players: Math.max(1, Math.min(players, court.capacity)) });
      setOk(`Booked — ${court.name} on ${fmtDate(b.date)} at ${fmtHour(b.startHour)} for ₹${b.price}.`);
      setBookOpen(false); setHour(null);
      setBookedHours((await courtsApi.slots(id, date)).bookedHours);
    } catch (err) { setError(err.message); }
  };
  if (!court) return <div className="page"><div className="wrap" style={{ padding: '60px 24px' }}>{error ? <p className="error-box">{error}</p> : <p>Loading the court…</p>}</div></div>;
  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 40 }}>
        <p><Link to="/courts">← All courts</Link></p>
        <span className="tag tag-red">{sportLabel(court.sport)}</span>{' '}
        <span className="tag">{court.indoor ? 'Indoor' : 'Outdoor'}</span>
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900, marginTop: 10 }}>{court.name}</h1>
        <p className="meta">{court.venue} · {court.area} · {court.surface}</p>
        <p style={{ maxWidth: 640 }}>{court.description}</p>
        <p className="price">₹{court.pricePerHour}<small> / hour · up to {court.capacity} players</small></p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {ok && <p className="ok-box" role="status">{ok}</p>}
        <section aria-labelledby="slots-h" style={{ marginTop: 24 }}>
          <h2 id="slots-h" style={{ fontSize: 26 }}>Book an hour</h2>
          <div className="date-row">
            <label htmlFor="cd-date"><strong>Date</strong></label>
            <input id="cd-date" type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
            <span className="drop-hint">{fmtDate(date)}</span>
          </div>
          <div className="slot-grid" role="group" aria-label="Bookable hours">
            {HOURS.map((h) => {
              const taken = bookedHours.includes(h);
              return (
                <button key={h} type="button" className={`slot${taken ? ' taken' : ''}${hour === h ? ' picked' : ''}`} disabled={taken} aria-pressed={hour === h} onClick={() => setHour(h)}>
                  {fmtHour(h)}{taken ? ' · taken' : ''}
                </button>
              );
            })}
          </div>
          <div style={{ marginTop: 16 }}>
            {user ? (
              <MagneticButton className="btn-red" disabled={hour === null} onClick={() => setBookOpen(true)}>
                {hour === null ? 'Pick an hour first' : `Book ${fmtHour(hour)} — ₹${court.pricePerHour}`}
              </MagneticButton>
            ) : (
              <Link className="btn btn-red" to="/login">Sign in to book</Link>
            )}
          </div>
        </section>
        <section aria-labelledby="diagram-h" style={{ marginTop: 32 }}>
          <h2 id="diagram-h" style={{ fontSize: 26 }}>The shape of the game</h2>
          <div style={{ maxWidth: 560 }}><CourtDiagram sport={court.sport} lineup={[]} /></div>
        </section>
        <section aria-labelledby="court-games-h" style={{ marginTop: 32 }}>
          <h2 id="court-games-h" style={{ fontSize: 26 }}>Games here</h2>
          {games.length ? (
            <div className="games-grid" style={{ marginTop: 14 }}>
              {games.map((g) => (
                <article className="card" key={g._id}>
                  <h3><Link to={`/games/${g._id}`}>{g.title}</Link></h3>
                  <p className="meta">{fmtDate(g.date)} · {fmtHour(g.startHour)} · {g.players.length}/{g.maxPlayers} players</p>
                  <div className="card-actions"><Link className="btn btn-sm btn-blue" to={`/games/${g._id}`}>Open the game</Link></div>
                </article>
              ))}
            </div>
          ) : <p className="drop-hint">No games scheduled here yet.</p>}
        </section>
      </div>
      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title={`Book ${court.name}`}>
        {hour !== null && (
          <>
            <p><strong>{fmtDate(date)} at {fmtHour(hour)}</strong> · ₹{court.pricePerHour} for the hour.</p>
            <div className="field">
              <label htmlFor="cd-players">How many players?</label>
              <input id="cd-players" type="number" min="1" max={court.capacity} value={players} onChange={(e) => setPlayers(Number(e.target.value))} />
            </div>
            <div className="modal-actions">
              <MagneticButton className="btn-red" onClick={confirmBooking}>Confirm booking — ₹{court.pricePerHour}</MagneticButton>
              <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
