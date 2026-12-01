import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { onAirApi } from '../api';

function SignalMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="16" cy="16" r="3" fill="var(--amber)" />
      <path d="M16 2v4M16 26v4M2 16h4M26 16h4" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export default function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [ticker, setTicker] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () => onAirApi.all()
      .then((rows) => {
        if (!alive) return;
        const live = rows.find((r) => r.current);
        setTicker(live ? { station: live.station, current: live.current } : (rows[0]?.next ? { station: rows[0].station, next: rows[0].next } : null));
      })
      .catch(() => {});
    load();
    const id = setInterval(load, 30000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  return (
    <header className="nav">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="nav-inner">
        <Link className="brand" to="/" aria-label="Airwave home">
          <SignalMark />
          <span className="brand-name">AIRWAVE</span>
          <span className="brand-sub">community radio</span>
        </Link>

        <button
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? '✕ CLOSE' : '☰ MENU'}
        </button>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/stations" onClick={() => setMenuOpen(false)}>Stations</NavLink>
          {user && (user.role === 'manager' || user.role === 'presenter') && (
            <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
          )}
          {user ? (
            <>
              <span className="nav-user">{user.name} · {user.role}</span>
              <button className="btn btn-ghost" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={() => setMenuOpen(false)}>Sign in</NavLink>
              <NavLink className="btn btn-solid" to="/register" onClick={() => setMenuOpen(false)}>Join the air</NavLink>
            </>
          )}
        </nav>
      </div>

      <div className="ticker" role="status" aria-live="polite">
        <span className="ticker-dot" aria-hidden="true" />
        {ticker?.current ? (
          <span>ON AIR NOW — <strong>{ticker.current.title}</strong> with {ticker.current.presenterName} · {ticker.station.name} {ticker.station.frequency} · {ticker.current.minutesLeft} min left</span>
        ) : ticker?.next ? (
          <span>NEXT UP — <strong>{ticker.next.title}</strong> · {ticker.next.dayName} {ticker.next.slot} · {ticker.station.name}</span>
        ) : (
          <span>THE DIAL IS QUIET — browse the stations and request a song</span>
        )}
      </div>
    </header>
  );
}
