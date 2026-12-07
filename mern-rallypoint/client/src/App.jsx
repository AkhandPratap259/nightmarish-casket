import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { authApi, setToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Courts from './pages/Courts.jsx';
import CourtDetail from './pages/CourtDetail.jsx';
import Games from './pages/Games.jsx';
import GameDetail from './pages/GameDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill="#f2ecdd" stroke="#1a1712" strokeWidth="3" />
      <circle cx="32" cy="32" r="19" fill="#d93a1e" />
      <rect x="14" y="36" width="36" height="9" fill="#2246c8" opacity="0.9" />
      <path d="M32 8 L49 29 L15 29 Z" fill="#f2b705" opacity="0.95" />
    </svg>
  );
}

function MagneticCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0;
    const move = (e) => { x = e.clientX; y = e.clientY; };
    const over = (e) => { ringRef.current?.classList.toggle('grow', !!e.target.closest('a,button,.drag-card,.pitch-slot')); };
    const loop = () => {
      rx += (x - rx) * 0.22; ry += (y - ry) * 0.22;
      // Keep the ring inside the viewport when it shrinks under the pointer.
      const cx = Math.max(0, Math.min(rx, window.innerWidth));
      const cy = Math.max(0, Math.min(ry, window.innerHeight));
      if (dotRef.current) dotRef.current.style.transform = `translate(${x - 4}px, ${y - 4}px)`;
      if (ringRef.current) ringRef.current.style.transform = `translate(${cx - 17}px, ${cy - 17}px)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerover', over);
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerover', over); cancelAnimationFrame(raf); };
  }, []);
  return (<><div className="cursor-dot" ref={dotRef} aria-hidden="true" /><div className="cursor-ring" ref={ringRef} aria-hidden="true" /></>);
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    authApi.me().then(setUser).catch(() => setUser(null)).finally(() => setReady(true));
  }, []);
  const login = async (email, password) => {
    const d = await authApi.login(email, password);
    setToken(d.token); setUser(d.user); return d.user;
  };
  const logout = () => { setToken(null); setUser(null); navigate('/'); };
  return (
    <AuthCtx.Provider value={{ user, setUser, login, logout, ready }}>
      <MagneticCursor />
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="site-header">
        <div className="wrap">
          <Link className="brand" to="/"><BrandMark /><span className="brand-name">Rally<em>Point</em></span></Link>
          <nav className="main-nav" aria-label="Main">
            <NavLink to="/courts">Courts</NavLink>
            <NavLink to="/games">Games</NavLink>
            <NavLink to="/bookings">My bookings</NavLink>
            <NavLink to="/dashboard">Dashboard</NavLink>
          </nav>
          <div className="auth-area">
            {user ? (
              <><span className="auth-name">{user.name} · {user.role}</span><button type="button" className="btn btn-sm" onClick={logout}>Sign out</button></>
            ) : (
              <Link className="btn btn-sm btn-red" to="/login">Sign in</Link>
            )}
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/courts" element={<Courts />} />
          <Route path="/courts/:id" element={<CourtDetail />} />
          <Route path="/games" element={<Games />} />
          <Route path="/games/:id" element={<GameDetail />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <span><strong>RallyPoint</strong> — find your five, book the court, settle the score.</span>
          <span>© 2026 Akhand · Day 34 of the daily MERN series</span>
        </div>
      </footer>
    </AuthCtx.Provider>
  );
}
