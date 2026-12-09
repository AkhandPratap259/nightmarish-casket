import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import Starfield from '../components/Starfield.jsx';
import Carousel3D from '../components/Carousel3D.jsx';
import SiteDeck from '../components/SiteDeck.jsx';
import SkyGauge from '../components/SkyGauge.jsx';
import MoonIcon from '../components/MoonIcon.jsx';
import { sitesApi, inr } from '../api.js';

export default function Landing() {
  const [sites, setSites] = useState([]);
  const [moon, setMoon] = useState(null);
  const [feed, setFeed] = useState([]);
  const [saved, setSaved] = useState([]);
  const [passed, setPassed] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    sitesApi.list({ sort: 'score' })
      .then((d) => { setSites(d.sites); setMoon(d.moonTonight); })
      .catch(() => setError('The campsites could not be loaded. Check the server is running and refresh.'));
    const socket = io('/', { path: '/socket.io' });
    socket.emit('join');
    socket.on('booking', (ev) => setFeed((f) => [{ text: `Pitch ${ev.pitch} claimed at ${ev.site} — ${ev.nights} night${ev.nights > 1 ? 's' : ''} from ${ev.from}`, at: Date.now() }, ...f].slice(0, 6)));
    socket.on('booking-cancelled', (ev) => setFeed((f) => [{ text: `A pitch freed up at ${ev.site} (${ev.from})`, at: Date.now() }, ...f].slice(0, 6)));
    socket.on('site-added', (ev) => setFeed((f) => [{ text: `New campsite listed: ${ev.name}, ${ev.location}`, at: Date.now() }, ...f].slice(0, 6)));
    return () => socket.disconnect();
  }, []);

  const featured = sites.slice(0, 3);
  const avgScore = sites.length ? Math.round(sites.reduce((s, x) => s + x.sky.score, 0) / sites.length) : 0;
  const cheapest = sites.length ? Math.min(...sites.map((s) => s.pricePerNight)) : 0;
  const totalPitches = sites.reduce((s, x) => s + x.pitches, 0);
  const darkest = sites.length ? Math.min(...sites.map((s) => s.bortle)) : null;

  return (
    <div className="landing">
      <section className="hero">
        <Starfield density={110} />
        <div className="hero-inner">
          <p className="kicker">Dark-sky campsite booking · India</p>
          <h1>Sleep under a sky you can <span className="chrome">actually see.</span></h1>
          <p className="lede">Eight campsites scored 0–100 on the real darkness above them — Bortle scale, tonight&apos;s moon, elevation and distance from city glow. The maths is on every card. Book a pitch before someone else does.</p>
          <div className="hero-cta">
            <Link className="btn primary" to="/sites">Browse the campsites</Link>
            <a className="btn ghost" href="#tonight">Tonight&apos;s sky ↓</a>
          </div>
          <div className="stat-strip" role="list">
            <div role="listitem"><strong>{sites.length}</strong><span>campsites</span></div>
            <div role="listitem"><strong>{totalPitches}</strong><span>pitches</span></div>
            <div role="listitem"><strong>{avgScore}/100</strong><span>average sky score</span></div>
            <div role="listitem"><strong>{cheapest ? inr(cheapest) : '—'}</strong><span>cheapest night</span></div>
            <div role="listitem"><strong>{darkest ? `Bortle ${darkest}` : '—'}</strong><span>darkest sky</span></div>
          </div>
        </div>
        <div className="hero-carousel">
          <Carousel3D sites={featured} />
        </div>
        <div className="horizon" aria-hidden="true" />
      </section>

      {error && <p className="error-box" role="alert">{error}</p>}

      <section className="command-centre" id="tonight" aria-label="Tonight's sky and live activity">
        <article className="panel moon-panel">
          <p className="panel-label">Tonight&apos;s sky · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          {moon ? (
            <div className="moon-row">
              <MoonIcon phase={moon.phase} size={92} label={`Moon tonight: ${moon.name}, ${Math.round(moon.illumination * 100)} percent illuminated`} />
              <div>
                <h2>{moon.name}</h2>
                <p>{Math.round(moon.illumination * 100)}% illuminated — the darker the moon, the more points every campsite earns tonight.</p>
                <p className="muted">Moon phase is computed from the real synodic cycle (29.53 days), not a lookup table.</p>
              </div>
            </div>
          ) : <p>Loading the moon…</p>}
        </article>
        <article className="panel live-panel">
          <p className="panel-label">Live wire · bookings as they happen</p>
          {feed.length === 0
            ? <p className="muted">Quiet so far tonight. Book a pitch and this wire lights up.</p>
            : <ul className="live-feed">{feed.map((f, i) => <li key={f.at + i}>{f.text}</li>)}</ul>}
        </article>
        <article className="panel score-panel">
          <p className="panel-label">How the score works</p>
          <ul className="score-explainer">
            <li><strong>35</strong> Darkness — the Bortle scale, 1 pristine to 9 inner-city</li>
            <li><strong>25</strong> Moon tonight — a new moon earns the full 25</li>
            <li><strong>15</strong> Elevation — thinner air, clearer stars</li>
            <li><strong>15</strong> Distance from city glow</li>
            <li><strong>10</strong> Value — price against the median campsite</li>
          </ul>
        </article>
      </section>

      <section className="deck-section" aria-label="Swipe the campsites">
        <div className="section-head">
          <h2>Swipe the deck</h2>
          <p>Drag a card right to save it, left to pass. The deck is the same eight campsites, ranked by tonight&apos;s sky score.</p>
        </div>
        <SiteDeck
          sites={sites}
          saved={saved}
          onSave={(s) => setSaved((prev) => (prev.some((x) => x._id === s._id) ? prev : [...prev, s]))}
          onPass={(s) => setPassed((prev) => [...prev, s])}
        />
        {saved.length > 0 && (
          <div className="shortlist">
            <h3>Your shortlist ({saved.length})</h3>
            <ul>
              {saved.map((s) => <li key={s._id}><Link to={`/sites/${s._id}`}>{s.name}</Link> — {s.location}, {inr(s.pricePerNight)}/night, score {s.sky.score}</li>)}
            </ul>
          </div>
        )}
      </section>

      <section className="preview" aria-label="Top campsites by sky score">
        <div className="section-head">
          <h2>Top skies tonight</h2>
          <p>Ranked by the same score you see on every card — no hidden ordering.</p>
        </div>
        <div className="preview-grid">
          {sites.slice(0, 4).map((site) => (
            <article key={site._id} className="site-card">
              <div className="site-card-head">
                <h3><Link to={`/sites/${site._id}`}>{site.name}</Link></h3>
                <span className="bortle-chip">Bortle {site.bortle}</span>
              </div>
              <p className="muted">{site.location}, {site.state} · {site.elevationM.toLocaleString('en-IN')} m</p>
              <SkyGauge sky={site.sky} compact />
              <p className="site-price">{inr(site.pricePerNight)} <small>/ night · {site.pitches} pitches</small></p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
