import { useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Sites from './pages/Sites.jsx';
import SiteDetail from './pages/SiteDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';
import { authApi, setToken } from './api.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [curtain, setCurtain] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    authApi.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // Curtain wipe (E1) on every route change: two panels sweep across.
  useEffect(() => {
    setCurtain(location.pathname);
    const t = setTimeout(() => setCurtain(null), 750);
    return () => clearTimeout(t);
  }, [location.pathname]);

  function signOut() {
    setToken(null);
    setUser(null);
    navigate('/');
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to main content</a>
      {curtain && (
        <div className="curtain" aria-hidden="true" key={curtain}>
          <span className="curtain-panel pink" />
          <span className="curtain-panel navy" />
        </div>
      )}
      <header className="nav">
        <Link className="brand" to="/" aria-label="StarCamp home">
          <span className="brand-mark" aria-hidden="true">✦</span> STARCAMP
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/sites">Campsites</NavLink>
          <NavLink to="/bookings">My bookings</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
        </nav>
        <div className="nav-auth">
          {authReady && user ? (
            <>
              <span className="user-chip">{user.name} · {user.role}</span>
              <button type="button" className="btn ghost small" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <Link className="btn small" to="/login">Sign in</Link>
          )}
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/sites" element={<Sites />} />
          <Route path="/sites/:id" element={<SiteDetail user={user} authReady={authReady} />} />
          <Route path="/bookings" element={<Bookings user={user} authReady={authReady} />} />
          <Route path="/dashboard" element={<Dashboard user={user} authReady={authReady} />} />
          <Route path="/login" element={<Auth onAuth={setUser} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">
        <p><strong>STARCAMP</strong> — dark-sky campsite booking. Scores from real Bortle, moon-phase, elevation, distance and price data.</p>
        <p>© 2026 Akhand · Built with the MERN stack</p>
      </footer>
    </div>
  );
}
