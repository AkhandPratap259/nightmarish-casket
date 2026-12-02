import React, { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import Nav from './components/Nav.jsx';
import Reveal from './components/Reveal.jsx';
import Landing from './pages/Landing.jsx';
import Offers from './pages/Offers.jsx';
import Requests from './pages/Requests.jsx';
import Exchanges from './pages/Exchanges.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';

let socket = null;
export function hiveSocket() {
  if (!socket) {
    socket = io('/', { autoConnect: false });
    socket.connect();
    socket.on('connect', () => socket.emit('join'));
    for (const ev of ['offer:created', 'request:created', 'exchange:updated']) {
      socket.on(ev, () => window.dispatchEvent(new CustomEvent('hive:update', { detail: ev })));
    }
  }
  return socket;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  useEffect(() => { hiveSocket(); }, []);
  const location = useLocation();
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <ScrollToTop />
      <Reveal />
      <Nav />
      <main id="main" key={location.pathname} className="page-enter">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/exchanges" element={<Exchanges />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="wrap footer-inner">
          <p>HourHive — a neighbourhood time bank. One hour of help, one hour of credit. No money changes hands — time does.</p>
          <p>© 2026 Akhand</p>
          <p><Link to="/offers">Browse offers</Link> · <Link to="/requests">Browse requests</Link></p>
        </div>
      </footer>
    </>
  );
}
