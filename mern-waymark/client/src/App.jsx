import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { authApi, setToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Hikes from './pages/Hikes.jsx';
import HikeDetail from './pages/HikeDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';

export const AuthContext = createContext({ user: null, authReady: false, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

function Protected({ children }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Checking the trailhead register…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [wire, setWire] = useState([]);
  const [slide, setSlide] = useState(0);
  const location = useLocation();
  const firstRoute = useRef(true);

  useEffect(() => {
    authApi.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // E3 slide-stack route transition: two editorial sheets stack across.
  useEffect(() => {
    if (firstRoute.current) { firstRoute.current = false; return; }
    setSlide((s) => s + 1);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => socket.emit('join'));
    const push = (text) => setWire((w) => [{ id: Date.now() + Math.random(), text }, ...w].slice(0, 4));
    socket.on('hike:new', (d) => push(`New hike: ${d.title} (${d.terrain})`));
    socket.on('booking:new', (d) => push(`A spot was booked on ${d.title} — ${d.spotsLeft} left`));
    socket.on('booking:advanced', (d) => push(`“${d.title}” moved to ${d.status}`));
    return () => socket.disconnect();
  }, []);

  const login = useCallback((token, u) => { setToken(token); setUser(u); }, []);
  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  return (
    <AuthContext.Provider value={{ user, authReady, login, logout }}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      {slide > 0 && (
        <div key={slide} className="slide-stack" aria-hidden="true">
          <span className="slide-sheet sheet-a" />
          <span className="slide-sheet sheet-b" />
        </div>
      )}
      <header className="site-head">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true" /> Waymark</Link>
        <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen((o) => !o)}>Menu</button>
        <nav className={`site-nav ${menuOpen ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/hikes">Hikes</NavLink>
          {user && <NavLink to="/bookings">My hikes</NavLink>}
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user ? (
            <>
              <span className="nav-user">{user.name} · {user.role}</span>
              <button type="button" className="btn btn-ghost btn-small" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register" className="btn btn-small">Join the trail</NavLink>
            </>
          )}
        </nav>
      </header>
      {wire.length > 0 && (
        <div className="wire" role="status" aria-live="polite">
          <span className="wire-label">Trail wire</span>
          {wire.map((w) => <span key={w.id} className="wire-item">{w.text}</span>)}
        </div>
      )}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/hikes" element={<Hikes />} />
        <Route path="/hikes/:id" element={<HikeDetail />} />
        <Route path="/bookings" element={<Protected><Bookings /></Protected>} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <footer className="site-foot">
        <p>Waymark — guided trails, honest scores, one spot at a time.</p>
        <p>© 2026 Akhand</p>
      </footer>
    </AuthContext.Provider>
  );
}
