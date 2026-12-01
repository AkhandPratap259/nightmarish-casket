import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Nav from './components/Nav';
import Landing from './pages/Landing';
import Stations from './pages/Stations';
import StationDetail from './pages/StationDetail';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p><strong>AIRWAVE</strong> — community radio, run by the community.</p>
        <p>Schedule a show, watch the dial, work the request line.</p>
        <p className="footer-copy">© 2026 Akhand</p>
      </div>
    </footer>
  );
}

export default function App() {
  const location = useLocation();
  return (
    <AuthProvider>
      <div className="app-shell">
        <div className="scanlines" aria-hidden="true" />
        <Nav />
        {/* Blur-dissolve route transition (E7): every route change
            re-mounts the page and dissolves in, in the precise-minimal
            motion personality (F6). */}
        <main id="main" className="route-fade" key={location.pathname}>
          <Routes location={location}>
            <Route path="/" element={<Landing />} />
            <Route path="/stations" element={<Stations />} />
            <Route path="/stations/:id" element={<StationDetail />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
