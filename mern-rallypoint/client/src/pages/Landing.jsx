import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { courtsApi, gamesApi, bookingsApi, fmtDate, fmtHour, sportLabel } from '../api.js';
import { useAuth } from '../App.jsx';
import MagneticButton from '../components/MagneticButton.jsx';
import Scramble from '../components/Scramble.jsx';

export default function Landing() {
  const { user } = useAuth();
  const [courts, setCourts] = useState([]);
  const [games, setGames] = useState([]);
  const [bookings, setBookings] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    courtsApi.list().then(setCourts).catch(() => setError('Courts could not be loaded.'));
    gamesApi.list({ status: 'open' }).then(setGames).catch(() => {});
    bookingsApi.list('mine').then((b) => setBookings(b.filter((x) => x.status === 'confirmed').length)).catch(() => {});
  }, []);
  const players = new Set(games.flatMap((g) => g.players.map((p) => String(p.user?._id || p.user)))).size;
  return (
    <div className="page">
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">Pickup sports · Court booking · Day 34</span>
            <h1><span className="riso" data-text="Find your five.">Find your five.</span><span className="line2">Book the court. Settle it on the pitch.</span></h1>
          </div>
          <div className="hero-figures" aria-hidden="true">
            <div className="shape shape-circle big-circle" />
            <div className="shape red-semi" />
            <div className="shape blue-square" />
            <div className="stamp"><strong>{courts.length || '—'}</strong>courts live now</div>
          </div>
          <p className="hero-sub">
            RallyPoint is the neighbourhood noticeboard for pickup sport. Book a court by the hour —
            one slot, one winner, no double-booking — then throw your players onto the pitch and let
            the balance score tell you if the sides are fair.
          </p>
          <div className="hero-cta">
            <MagneticButton className="btn-red" onClick={() => { document.getElementById('courts-rail')?.scrollIntoView({ behavior: 'smooth' }); }}>Browse courts</MagneticButton>
            <Link className="btn btn-blue" to="/games">Join a game</Link>
            {!user && <Link className="btn btn-yellow" to="/login">Sign in to play</Link>}
          </div>
        </div>
      </section>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          <span>5-a-side football</span><span>·</span><span>Basketball</span><span>·</span><span>Badminton</span><span>·</span><span>Tennis</span><span>·</span><span>Cricket nets</span><span>·</span>
          <span>5-a-side football</span><span>·</span><span>Basketball</span><span>·</span><span>Badminton</span><span>·</span><span>Tennis</span><span>·</span><span>Cricket nets</span><span>·</span>
        </div>
      </div>
      <div className="wrap">
        <div className="stat-strip" aria-label="Live figures">
          <div className="stat"><strong><Scramble text={String(courts.length)} /></strong><span>Courts listed</span></div>
          <div className="stat"><strong><Scramble text={String(games.length)} /></strong><span>Open games</span></div>
          <div className="stat"><strong><Scramble text={String(players)} /></strong><span>Players signed up</span></div>
          <div className="stat"><strong><Scramble text={String(bookings)} /></strong><span>Your confirmed bookings</span></div>
        </div>
        {error && <p className="error-box">{error}</p>}
        <section className="section" id="courts-rail" aria-labelledby="courts-h">
          <div className="section-head"><h2 id="courts-h">Courts this week</h2><Link className="btn btn-sm" to="/courts">All courts →</Link></div>
          <div className="rail">
            {courts.slice(0, 6).map((c) => (
              <article className="card" key={c._id}>
                <span className="tag tag-red">{sportLabel(c.sport)}</span>
                <h3><Link to={`/courts/${c._id}`}>{c.name}</Link></h3>
                <p className="meta">{c.venue} · {c.area}</p>
                <p>{c.description}</p>
                <p className="price">₹{c.pricePerHour}<small> / hour · {c.indoor ? 'indoor' : 'outdoor'} · {c.surface}</small></p>
                <div className="card-actions"><Link className="btn btn-sm btn-blue" to={`/courts/${c._id}`}>Book a slot</Link></div>
              </article>
            ))}
            {!courts.length && <p className="empty">No courts listed yet.</p>}
          </div>
        </section>
        <section className="section" aria-labelledby="games-h">
          <div className="section-head"><h2 id="games-h">Open games looking for players</h2><Link className="btn btn-sm" to="/games">All games →</Link></div>
          <div className="games-grid">
            {games.slice(0, 3).map((g) => (
              <article className="card" key={g._id}>
                <span className="tag tag-blue">{sportLabel(g.sport)}</span>
                <span className="tag tag-yellow">{g.level}</span>
                <h3><Link to={`/games/${g._id}`}>{g.title}</Link></h3>
                <p className="meta">{g.court?.name} · {fmtDate(g.date)} · {fmtHour(g.startHour)}</p>
                <p>{g.players.length} of {g.maxPlayers} players in · run by {g.createdBy?.name}</p>
                <div className="card-actions"><Link className="btn btn-sm btn-red" to={`/games/${g._id}`}>See the teams</Link></div>
              </article>
            ))}
            {!games.length && <p className="empty">No open games right now — start one.</p>}
          </div>
        </section>
        <section className="section" aria-labelledby="how-h">
          <div className="section-head"><h2 id="how-h">How a game comes together</h2></div>
          <div className="how-grid">
            <div className="how-card"><h3>Book the hour</h3><p>Pick a court and an hour. The slot is claimed atomically — if two people race for it, exactly one wins and the other gets a clear answer, not a double-booking.</p></div>
            <div className="how-card"><h3>Throw the players on</h3><p>Drag player cards onto the pitch positions — fling them, they land with inertia — or use the position menu. Every throw updates the balance score live.</p></div>
            <div className="how-card"><h3>Read the balance</h3><p>A transparent 0–100 score explains itself factor by factor: skill spread, position coverage, stamina and experience mix. No black box.</p></div>
          </div>
        </section>
      </div>
    </div>
  );
}
