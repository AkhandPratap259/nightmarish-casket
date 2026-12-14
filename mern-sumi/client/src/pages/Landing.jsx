import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fmtDate, inr, sessionsApi } from '../api.js';
import { useAuth } from '../App.jsx';
import InkStroke from '../components/InkStroke.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';
import SessionCard from '../components/SessionCard.jsx';

export default function Landing() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    sessionsApi.list().then((d) => setSessions(d.sessions)).catch((e) => setError(e.message));
  }, []);
  const top = sessions && sessions[0];
  const seatsOpen = sessions ? sessions.reduce((s, x) => s + x.seatsLeft, 0) : 0;
  const avg = sessions && sessions.length ? Math.round(sessions.reduce((s, x) => s + x.score, 0) / sessions.length) : 0;
  const cheapest = sessions && sessions.length ? Math.min(...sessions.map((s) => s.priceInr)) : 0;
  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <section className="bento" aria-label="Sumi studio">
        <div className="tile tile-hero">
          <span className="tape tape-tl" aria-hidden="true" />
          <p className="eyebrow">Calligraphy &amp; ink painting studio</p>
          <h1>One stroke, honestly scored.</h1>
          <p className="lede">
            Sumi matches you to calligraphy and sumi-e sessions with a transparent
            0–100 Stroke Fit Score — script affinity, level, session length,
            instructor rating and seats open, every factor shown. Press
            <kbd> Ctrl K</kbd> anywhere to search the calendar.
          </p>
          <div className="hero-actions">
            <Link to="/sessions" className="btn">Browse sessions</Link>
            {!user && <Link to="/register" className="btn btn-ghost">Join the studio</Link>}
            {user && <Link to="/bookings" className="btn btn-ghost">My seats</Link>}
          </div>
          {top && <InkStroke session={top} className="hero-stroke" />}
          {top && <p className="hero-note">Today&rsquo;s stroke is drawn from &ldquo;{top.title}&rdquo; — {top.durationMinutes} minutes, {top.seatsLeft} of {top.seatsTotal} seats open. The dashed vermilion line is brush pressure.</p>}
        </div>
        <div className="tile tile-vertical" aria-hidden="true">
          <span className="vertical-big">墨絵と書道</span>
          <span className="seal-stamp">墨</span>
        </div>
        <div className="tile tile-stats">
          <h2 className="tile-title">Studio ledger</h2>
          {error && <p className="error" role="alert">{error}</p>}
          {!sessions && !error && <p className="muted">Grinding the ink stick…</p>}
          {sessions && (
            <ul className="stat-list">
              <li><strong>{sessions.length}</strong><span>sessions open</span></li>
              <li><strong>{seatsOpen}</strong><span>seats open</span></li>
              <li><strong>{avg}/100</strong><span>average stroke fit</span></li>
              <li><strong>{inr(cheapest)}</strong><span>cheapest seat</span></li>
            </ul>
          )}
        </div>
        <div className="tile tile-top">
          <span className="tape tape-tr" aria-hidden="true" />
          <h2 className="tile-title">{user ? 'Your top stroke fit' : 'Top stroke fit today'}</h2>
          {top ? (
            <>
              <p className="top-title"><Link to={`/sessions/${top._id}`}>{top.title}</Link></p>
              <p className="muted">{top.script} · {top.city} · {fmtDate(top.startsAt)} · {top.seatsLeft} seats left</p>
              <ScoreGauge score={top.score} factors={top.factors} showFactors />
            </>
          ) : <p className="muted">Loading the calendar…</p>}
        </div>
        <div className="tile tile-note">
          <h2 className="tile-title">How booking works</h2>
          <ol className="steps">
            <li><strong>Book a seat</strong> — the claim is atomic, so the last seat can never be sold twice.</li>
            <li><strong>Table prepared</strong> — your instructor lays out brush, ink and washi.</li>
            <li><strong>In session</strong> — you confirm you are at the table.</li>
            <li><strong>Completed</strong> — take the piece home, seal-stamped.</li>
          </ol>
        </div>
        <div className="tile tile-scripts">
          <h2 className="tile-title">Scripts on the calendar</h2>
          <ul className="script-chips">
            {['Kaisho 楷', 'Gyosho 行', 'Sosho 草', 'Sumi-e 墨', 'Kana か', 'Kanji 漢', 'Seal carving 印', 'Brush lettering 筆'].map((s) => (
              <li key={s}><Link to="/sessions">{s}</Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="Sessions preview">
        <div className="section-head">
          <h2>On the washi this fortnight</h2>
          <Link to="/sessions">All sessions →</Link>
        </div>
        {!sessions && !error && <p className="muted">Loading sessions…</p>}
        {sessions && sessions.length === 0 && <p className="empty">No sessions yet — the ink is still being ground.</p>}
        <div className="card-grid">
          {sessions && sessions.slice(0, 4).map((s) => <SessionCard key={s._id} session={s} />)}
        </div>
      </section>
    </main>
  );
}
