import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { authApi, setToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Sessions from './pages/Sessions.jsx';
import SessionDetail from './pages/SessionDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';

export const AuthContext = createContext({ user: null, authReady: false, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

function Protected({ children }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted mono">OPENING THE ATELIER…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [wire, setWire] = useState([]);
  const [ripple, setRipple] = useState(null);
  const location = useLocation();
  const firstRoute = useRef(true);
  const clickPoint = useRef({ x: '50%', y: '40%' });

  useEffect(() => {
    authApi.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // E5 shared-element morph: card title/gauge morph to detail (View Transitions); veil is the fallback wash.
  useEffect(() => {
    function onClick(e) {
      const a = e.target.closest && e.target.closest('a[href^="/"]');
      if (a) clickPoint.current = { x: `${e.clientX}px`, y: `${e.clientY}px` };
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  useEffect(() => {
    if (firstRoute.current) { firstRoute.current = false; return undefined; }
    setMenuOpen(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    setRipple({ key: Date.now(), ...clickPoint.current });
    const t = setTimeout(() => setRipple(null), 750);
    return () => clearTimeout(t);
  }, [location.pathname]);

  useEffect(() => {
    const socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => socket.emit('join'));
    const push = (text) => setWire((w) => [{ id: Date.now() + Math.random(), text }, ...w].slice(0, 4));
    socket.on('session:new', (d) => push(`New workshop: ${d.title} (${d.location})`));
    socket.on('booking:new', (d) => push(`A seat was reserved for ${d.title} — ${d.seatsLeft} left`));
    socket.on('booking:advanced', (d) => push(`"${d.title}" booking moved to ${d.status}`));
    socket.on('session:cancelled', (d) => push(`Workshop cancelled: ${d.title}`));
    return () => socket.disconnect();
  }, []);

  const login = useCallback((token, u) => { setToken(token); setUser(u); }, []);
  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  return (
    <AuthContext.Provider value={{ user, authReady, login, logout }}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <div className="star-bg" aria-hidden="true" />
      {ripple && (
        <div
          key={ripple.key}
          className="page-flip-veil"
          aria-hidden="true"
          style={{ '--ripple-x': ripple.x, '--ripple-y': ripple.y }}
        />
      )}
      <header className="site-head">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true" /> PetalNoir</Link>
        <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen((o) => !o)}>Menu</button>
        <nav className={`site-nav ${menuOpen ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/sessions">Workshops</NavLink>
          {user && <NavLink to="/bookings">My bookings</NavLink>}
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user ? (
            <>
              <span className="nav-user">{user.name} · {user.role}</span>
              <button type="button" className="btn btn-ghost btn-small" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register" className="btn btn-small">Join PetalNoir</NavLink>
            </>
          )}
        </nav>
      </header>
      {wire.length > 0 && (
        <div className="wire" role="status" aria-live="polite">
          <span className="wire-label">Petal wire</span>
          {wire.map((w) => <span key={w.id} className="wire-item">{w.text}</span>)}
        </div>
      )}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/sessions" element={<Sessions />} />
        <Route path="/sessions/:id" element={<SessionDetail />} />
        <Route path="/bookings" element={<Protected><Bookings /></Protected>} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer className="site-foot">
        <p>PetalNoir — workshop seats, honestly scored against your style and the stems in front of you. Demo data, seeded fresh on boot; stem-freshness index values are demo values, not live measurements.</p>
        <p>© 2026 Akhand</p>
      </footer>
    </AuthContext.Provider>
  );
}
