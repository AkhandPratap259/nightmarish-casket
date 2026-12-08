import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { authApi, setToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Market from './pages/Market.jsx';
import BoxDetail from './pages/BoxDetail.jsx';
import Orders from './pages/Orders.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill="#ffc700" stroke="#141414" strokeWidth="3" />
      <circle cx="32" cy="34" r="16" fill="#ff3b30" stroke="#141414" strokeWidth="3" />
      <circle cx="26" cy="30" r="3" fill="#141414" />
      <circle cx="38" cy="30" r="3" fill="#141414" />
      <path d="M26 40 Q32 45 38 40" fill="none" stroke="#141414" strokeWidth="3" strokeLinecap="round" />
      <path d="M32 18 L28 8 M32 18 L36 8 M32 18 L32 6" stroke="#00a651" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

// E8 Glitch cut: a brief full-screen glitch flash on every route change.
// Skipped entirely under prefers-reduced-motion.
function GlitchCut() {
  const { pathname } = useLocation();
  const [cutting, setCutting] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    setCutting(true);
    const t = setTimeout(() => setCutting(false), 320);
    return () => clearTimeout(t);
  }, [pathname]);
  if (!cutting) return null;
  return <div className="glitch-cut" aria-hidden="true"><span>HARVESTHUB</span></div>;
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
      <GlitchCut />
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="site-header">
        <div className="wrap">
          <Link className="brand" to="/"><BrandMark /><span className="brand-name">Harvest<em>Hub</em></span></Link>
          <nav className="main-nav" aria-label="Main">
            <NavLink to="/market">Market</NavLink>
            <NavLink to="/orders">My orders</NavLink>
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
          <Route path="/market" element={<Market />} />
          <Route path="/boxes/:id" element={<BoxDetail />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <span><strong>HarvestHub</strong> — picked this week, at your door by Saturday.</span>
          <span>© 2026 Akhand · Day 35 of the daily MERN series</span>
        </div>
      </footer>
    </AuthCtx.Provider>
  );
}
