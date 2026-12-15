import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { authApi, setToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Departures from './pages/Departures.jsx';
import DepartureDetail from './pages/DepartureDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';

export const AuthContext = createContext({ user: null, authReady: false, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

function Protected({ children }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted mono">TUNING THE SIGNAL…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [wire, setWire] = useState([]);
  const [curtain, setCurtain] = useState(0);
  const location = useLocation();
  const firstRoute = useRef(true);

  useEffect(() => {
    authApi.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // E1 curtain wipe route transition: a phosphor curtain sweeps across.
  useEffect(() => {
    if (firstRoute.current) { firstRoute.current = false; return; }
    setCurtain((s) => s + 1);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => socket.emit('join'));
    const push = (text) => setWire((w) => [{ id: Date.now() + Math.random(), text }, ...w].slice(0, 4));
    socket.on('departure:new', (d) => push(`New departure: ${d.title} (${d.fromCity} to ${d.toCity})`));
    socket.on('booking:new', (d) => push(`A berth was booked on ${d.title} — ${d.berthsLeft} left`));
    socket.on('booking:advanced', (d) => push(`"${d.title}" booking moved to ${d.status}`));
    socket.on('departure:cancelled', (d) => push(`Departure cancelled: ${d.title}`));
    return () => socket.disconnect();
  }, []);

  const login = useCallback((token, u) => { setToken(token); setUser(u); }, []);
  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  return (
    <AuthContext.Provider value={{ user, authReady, login, logout }}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      {/* D20 SVG displacement filter, applied on card/headline hover */}
      <svg className="svg-defs" aria-hidden="true" focusable="false">
        <defs>
          <filter id="nightline-wobble">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" />
          </filter>
        </defs>
      </svg>
      {curtain > 0 && <div key={curtain} className="curtain" aria-hidden="true" />}
      <header className="site-head">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true">N</span> Nightline</Link>
        <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen((o) => !o)}>Menu</button>
        <nav className={`site-nav ${menuOpen ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/departures">Departures</NavLink>
          {user && <NavLink to="/bookings">My berths</NavLink>}
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user ? (
            <>
              <span className="nav-user">{user.name} · {user.role}</span>
              <button type="button" className="btn btn-ghost btn-small" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register" className="btn btn-small">Join Nightline</NavLink>
            </>
          )}
        </nav>
      </header>
      {wire.length > 0 && (
        <div className="wire" role="status" aria-live="polite">
          <span className="wire-label">Signal wire</span>
          {wire.map((w) => <span key={w.id} className="wire-item">{w.text}</span>)}
        </div>
      )}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/departures" element={<Departures />} />
        <Route path="/departures/:id" element={<DepartureDetail />} />
        <Route path="/bookings" element={<Protected><Bookings /></Protected>} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer className="site-foot">
        <p>Nightline — overnight berths, honestly scored. Demo data, seeded fresh on boot.</p>
        <p>© 2026 Akhand</p>
      </footer>
    </AuthContext.Provider>
  );
}
