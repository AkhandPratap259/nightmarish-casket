import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { gigsApi, dashboardApi } from '../api';
import { useAuth } from '../context/AuthContext';
import GigDensityChart from '../components/GigDensityChart.jsx';
import Reveal from '../components/Reveal.jsx';
import { formatDate, formatRupees, formatTime } from '../api';

const GENRES = ['Indie Rock', 'Acoustic', 'Soul', 'Blues', 'Electronic', 'Fusion', 'Folk', 'Jazz', 'R&B'];

export default function Landing() {
  const { user } = useAuth();
  const [tonight, setTonight] = useState([]);
  const [openCount, setOpenCount] = useState(0);

  useEffect(() => {
    dashboardApi.tonight().then((d) => setTonight(d.tonight.slice(0, 3))).catch(() => {});
    gigsApi.list({ status: 'open' }).then((g) => setOpenCount(g.length)).catch(() => {});
  }, []);

  return (
    <div className="page">
      <div className="wrap">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-main">
            <span className="kicker" style={{ background: 'var(--yellow)', color: 'var(--ink)' }}>Live · Tonight · On stage</span>
            <h1 id="hero-title">
              Gigs get booked.<br />
              <span className="hl-y">Acts get heard.</span><br />
              <span className="hl-r">No middlemen.</span>
            </h1>
            <p>
              GigDeck is the booking desk where venues post real slots and musicians
              swipe the deck, apply with a setlist, and get a transparent match score.
              One gig, one act — decided in the open.
            </p>
            <div className="hero-bug-row" aria-label="Live board figures">
              <span className="score-bug"><span className="bug-label">OPEN SLOTS</span><span className="bug-score">{openCount}</span></span>
              <span className="score-bug"><span className="bug-label">TONIGHT</span><span className="bug-score hot">{tonight.length}</span></span>
              <span className="score-bug"><span className="bug-label">FEE UP TO</span><span className="bug-score">₹35K</span></span>
            </div>
            <div className="hero-cta-row">
              <Link className="btn primary" to="/browse">Swipe the deck →</Link>
              <Link className="btn ghost" to="/tonight">Tonight&rsquo;s board</Link>
            </div>
          </div>
          <div className="hero-side">
            <div className="clay yellow">
              <p className="panel-title"><span className="dot" />For musicians</p>
              <p>Browse open slots as a card deck. Swipe right to apply with your setlist — the fit check tells you before you send it whether your set fits the slot.</p>
              {user?.role === 'musician'
                ? <Link className="btn small ink" to="/browse">Open my deck</Link>
                : <Link className="btn small ink" to="/register">Join as a musician</Link>}
            </div>
            <div className="clay mint">
              <p className="panel-title"><span className="dot" />For venues</p>
              <p>Post a slot with date, genre, fee and capacity. Ranked applicants arrive with a match score broken down factor by factor — and accepting one books the gig, atomically.</p>
              {user?.role === 'venue'
                ? <Link className="btn small ink" to="/venue-desk">Open the venue desk</Link>
                : <Link className="btn small ink" to="/register">Join as a venue</Link>}
            </div>
          </div>
        </section>
      </div>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...GENRES, ...GENRES].map((g, i) => (
            <span key={i}>♪ {g} &nbsp;·&nbsp; </span>
          ))}
        </div>
      </div>

      <div className="wrap">
        <Reveal>
          <section className="panels" aria-labelledby="tonight-title">
            <div className="panel clay">
              <h2 id="tonight-title">Tonight on stage</h2>
              {tonight.length === 0 ? (
                <p>No gigs are scheduled for tonight yet — venues post new slots all week.</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {tonight.map((g) => (
                    <li key={g.id} style={{ borderBottom: '2px solid rgba(20,33,61,.15)', padding: '10px 0' }}>
                      <Link to={`/gigs/${g.id}`} style={{ fontWeight: 800, color: 'var(--ink)', textDecoration: 'none' }}>{g.title}</Link>
                      <br />
                      <span className="gig-meta">{g.venue?.name} · {formatTime(g.startMin)} · {formatRupees(g.feeOffered)} · {g.status}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p style={{ marginTop: '16px' }}><Link className="btn small" to="/tonight">Full tonight board →</Link></p>
            </div>
            <div className="panel clay sky">
              <h2>How the week looks</h2>
              <GigDensityChart />
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="panels" style={{ marginTop: '32px' }} aria-labelledby="how-title">
            <div className="panel wide clay peach">
              <h2 id="how-title">How a booking works</h2>
              <ol style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', listStyle: 'none', margin: 0, padding: 0 }}>
                <li><b>1 · Venue posts a slot</b><br /><span className="gig-meta">Date, times, genre, fee in ₹, capacity and stage.</span></li>
                <li><b>2 · Musicians swipe &amp; apply</b><br /><span className="gig-meta">A swipe right opens the setlist builder with a fit check.</span></li>
                <li><b>3 · The venue picks one</b><br /><span className="gig-meta">Accepting books the gig and auto-rejects the other applications.</span></li>
                <li><b>4 · Everyone hears it live</b><br /><span className="gig-meta">New gigs and status changes arrive over Socket.io.</span></li>
              </ol>
            </div>
          </section>
        </Reveal>

        {!user && (
          <Reveal>
            <section className="clay" style={{ marginTop: '32px' }} aria-labelledby="demo-title">
              <h2 id="demo-title">Try it with the demo accounts</h2>
              <p className="demo-box">
                Demo data is seeded on first start. Musician: <code>demo@gigdeck.example</code> · Venue: <code>venue@gigdeck.example</code> · Fan: <code>fan@gigdeck.example</code> · Admin: <code>admin@gigdeck.example</code> — password for all is <code>GigDeck123!</code>
              </p>
              <Link className="btn primary" to="/login">Sign in with a demo account</Link>
            </section>
          </Reveal>
        )}
      </div>
    </div>
  );
}
