import { useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Rides from './pages/Rides.jsx';
import RideDetail from './pages/RideDetail.jsx';
import Bookings from './pages/Bookings.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';
import { authApi, setToken } from './api.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [zoom, setZoom] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    authApi.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // Cross-zoom (E4) on every route change: the page scales out from the
  // centre and the new one bounces in (F3 Playful bounce).
  useEffect(() => {
    setZoom(location.pathname);
    const t = setTimeout(() => setZoom(null), 650);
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
      {zoom && (
        <div className="zoom-wipe" aria-hidden="true" key={zoom}>
          <span className="zoom-blob pink" />
          <span className="zoom-blob mint" />
          <span className="zoom-blob lilac" />
        </div>
      )}
      <header className="nav">
        <Link className="brand" to="/" aria-label="RideLoop home">
          <span className="brand-mark" aria-hidden="true">◐</span> RIDELOOP
        </Link>
        <nav aria-label="Main navigation">
          <NavLink to="/rides">Rides</NavLink>
          <NavLink to="/bookings">My rides</NavLink>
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
          <Route path="/rides" element={<Rides user={user} authReady={authReady} />} />
          <Route path="/rides/:id" element={<RideDetail user={user} authReady={authReady} />} />
          <Route path="/bookings" element={<Bookings user={user} authReady={authReady} />} />
          <Route path="/dashboard" element={<Dashboard user={user} authReady={authReady} />} />
          <Route path="/login" element={<Auth onAuth={setUser} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">
        <p><strong>RIDELOOP</strong> — neighbourhood carpooling. Scores from real driver ratings, fares, free seats, route directness and CO₂ saved.</p>
        <p>© 2026 Akhand · Built with the MERN stack</p>
      </footer>
    </div>
  );
}
