import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { gamesApi, courtsApi, SPORTS, fmtDate, fmtHour, sportLabel } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import MagneticButton from '../components/MagneticButton.jsx';

export default function Games() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [games, setGames] = useState([]);
  const [sport, setSport] = useState('');
  const [courts, setCourts] = useState([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [createOpen, setCreateOpen] = useState(!!params.get('court'));
  const [form, setForm] = useState({ title: '', sport: 'football5', court: params.get('court') || '', date: '2026-12-11', startHour: 19, maxPlayers: 10, level: 'casual' });
  const load = () => gamesApi.list({ sport }).then(setGames).catch(() => setError('Games could not be loaded.'));
  useEffect(() => { load(); }, [sport]);
  useEffect(() => { courtsApi.list().then(setCourts).catch(() => {}); }, []);
  const createGame = async () => {
    setError(''); setOk('');
    try {
      const g = await gamesApi.create({ ...form, startHour: Number(form.startHour), maxPlayers: Number(form.maxPlayers) });
      setOk(`Game created — ${g.title}. You are in.`);
      setCreateOpen(false); load();
    } catch (err) { setError(err.message); }
  };
  const join = async (id) => {
    setError(''); setOk('');
    try { await gamesApi.join(id); setOk('You are in. See you on the pitch.'); load(); }
    catch (err) { setError(err.message); }
  };
  const leave = async (id) => {
    setError(''); setOk('');
    try { await gamesApi.leave(id); setOk('You left the game.'); load(); }
    catch (err) { setError(err.message); }
  };
  const courtsForSport = courts.filter((c) => c.sport === form.sport);
  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900 }}>Games</h1>
        <p style={{ maxWidth: 640 }}>Open pickup games looking for players. Join one, then open it to build the two sides — drag players onto the pitch and watch the balance score.</p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {ok && <p className="ok-box" role="status">{ok}</p>}
        <div className="filters" style={{ paddingLeft: 0 }}>
          <button type="button" className={`chip${sport === '' ? ' on' : ''}`} onClick={() => setSport('')}>All sports</button>
          {SPORTS.map((s) => (
            <button key={s.id} type="button" className={`chip${sport === s.id ? ' on' : ''}`} onClick={() => setSport(s.id)}>{s.short}</button>
          ))}
          {user && <MagneticButton className="btn-yellow" onClick={() => setCreateOpen(true)}>+ Start a game</MagneticButton>}
          {!user && <Link className="btn btn-sm" to="/login">Sign in to start a game</Link>}
        </div>
        <div className="games-grid" style={{ marginTop: 18 }}>
          {games.map((g) => {
            const inGame = user && g.players.some((p) => String(p.user?._id || p.user) === user.id);
            return (
              <article className="card" key={g._id}>
                <span className="tag tag-blue">{sportLabel(g.sport)}</span>{' '}
                <span className="tag tag-yellow">{g.level}</span>{' '}
                <span className="tag">{g.status}</span>
                <h3><Link to={`/games/${g._id}`}>{g.title}</Link></h3>
                <p className="meta">{g.court?.name} · {fmtDate(g.date)} · {fmtHour(g.startHour)}</p>
                <p>{g.players.length} of {g.maxPlayers} players in · run by {g.createdBy?.name}</p>
                <div className="card-actions">
                  <Link className="btn btn-sm btn-blue" to={`/games/${g._id}`}>Build the teams</Link>
                  {user && !inGame && g.status === 'open' && <button type="button" className="btn btn-sm btn-red" onClick={() => join(g._id)}>Join</button>}
                  {user && inGame && <button type="button" className="btn btn-sm btn-ghost" onClick={() => leave(g._id)}>Leave</button>}
                </div>
              </article>
            );
          })}
          {!games.length && <p className="empty">No games match that filter.</p>}
        </div>
      </div>
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Start a game">
        <div className="field">
          <label htmlFor="g-title">Game name</label>
          <input id="g-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Friday Night 5s" />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="g-sport">Sport</label>
            <select id="g-sport" value={form.sport} onChange={(e) => setForm({ ...form, sport: e.target.value })}>
              {SPORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="g-level">Level</label>
            <select id="g-level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              <option value="casual">Casual</option>
              <option value="competitive">Competitive</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="g-court">Court</label>
          <select id="g-court" value={form.court} onChange={(e) => setForm({ ...form, court: e.target.value })}>
            <option value="">Choose a court…</option>
            {courtsForSport.map((c) => <option key={c._id} value={c._id}>{c.name} — ₹{c.pricePerHour}/hr</option>)}
          </select>
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="g-date">Date</label>
            <input id="g-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="g-hour">Start hour</label>
            <input id="g-hour" type="number" min="7" max="21" value={form.startHour} onChange={(e) => setForm({ ...form, startHour: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="g-max">Max players</label>
          <input id="g-max" type="number" min="2" max="22" value={form.maxPlayers} onChange={(e) => setForm({ ...form, maxPlayers: e.target.value })} />
        </div>
        <div className="modal-actions">
          <MagneticButton className="btn-red" onClick={createGame}>Create game</MagneticButton>
          <button type="button" className="btn btn-ghost" onClick={() => setCreateOpen(false)}>Cancel</button>
        </div>
      </Modal>
    </div>
  );
}
