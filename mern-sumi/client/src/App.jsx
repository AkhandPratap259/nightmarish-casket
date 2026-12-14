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
import CommandPalette from './components/CommandPalette.jsx';
import RadialMenu from './components/RadialMenu.jsx';

export const AuthContext = createContext({ user: null, authReady: false, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

function Protected({ children }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <main id="main" className="wrap page" tabIndex={-1}><p className="muted">Unrolling the washi…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [wire, setWire] = useState([]);
  const [split, setSplit] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();
  const firstRoute = useRef(true);

  useEffect(() => {
    authApi.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // E6 split-panel open route transition: two washi panels part like doors.
  useEffect(() => {
    if (firstRoute.current) { firstRoute.current = false; return; }
    setSplit((s) => s + 1);
    setMenuOpen(false);
  }, [location.pathname]);

  // D14: Ctrl/Cmd+K opens the command palette from anywhere.
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const socket = io({ transports: ['websocket', 'polling'] });
    socket.on('connect', () => socket.emit('join'));
    const push = (text) => setWire((w) => [{ id: Date.now() + Math.random(), text }, ...w].slice(0, 4));
    socket.on('session:new', (d) => push(`New session: ${d.title} (${d.script}, ${d.city})`));
    socket.on('booking:new', (d) => push(`A seat was booked in ${d.title} — ${d.seatsLeft} left`));
    socket.on('booking:advanced', (d) => push(`"${d.title}" moved to ${d.status}`));
    socket.on('session:cancelled', (d) => push(`Session cancelled: ${d.title}`));
    return () => socket.disconnect();
  }, []);

  const login = useCallback((token, u) => { setToken(token); setUser(u); }, []);
  const logout = useCallback(() => { setToken(null); setUser(null); }, []);

  return (
    <AuthContext.Provider value={{ user, authReady, login, logout }}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      {split > 0 && (
        <div key={split} className="split-panel" aria-hidden="true">
          <span className="split-half split-left" />
          <span className="split-half split-right" />
        </div>
      )}
      <header className="site-head">
        <Link to="/" className="brand"><span className="brand-seal" aria-hidden="true">墨</span> Sumi</Link>
        <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-label="Toggle navigation" onClick={() => setMenuOpen((o) => !o)}>Menu</button>
        <nav className={`site-nav ${menuOpen ? 'open' : ''}`} aria-label="Main">
          <NavLink to="/sessions">Sessions</NavLink>
          {user && <NavLink to="/bookings">My seats</NavLink>}
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          <button type="button" className="btn btn-ghost btn-small palette-btn" onClick={() => setPaletteOpen(true)}>
            Palette <kbd>Ctrl K</kbd>
          </button>
          {user ? (
            <>
              <span className="nav-user">{user.name} · {user.role}</span>
              <button type="button" className="btn btn-ghost btn-small" onClick={logout}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register" className="btn btn-small">Join the studio</NavLink>
            </>
          )}
        </nav>
      </header>
      {wire.length > 0 && (
        <div className="wire" role="status" aria-live="polite">
          <span className="wire-label">Ink wire</span>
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
        <p>Sumi — ink, washi and honest scores, one seat at a time.</p>
        <p>© 2026 Akhand</p>
      </footer>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} user={user} />
      <RadialMenu user={user} onOpenPalette={() => setPaletteOpen(true)} />
    </AuthContext.Provider>
  );
}
