import React, { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import Nav from './components/Nav.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Browse from './pages/Browse.jsx';
import GigDetail from './pages/GigDetail.jsx';
import MyGigs from './pages/MyGigs.jsx';
import VenueDesk from './pages/VenueDesk.jsx';
import Tonight from './pages/Tonight.jsx';
import Followed from './pages/Followed.jsx';
import Admin from './pages/Admin.jsx';
import NotFound from './pages/NotFound.jsx';

const socket = io(undefined, { autoConnect: false });

export function getSocket() {
  return socket;
}

export default function App() {
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useEffect(() => {
    socket.connect();
    socket.emit('join');
    function onGig(payload) {
      window.dispatchEvent(new CustomEvent('gigdeck:refresh', { detail: payload }));
    }
    socket.on('gig-created', onGig);
    socket.on('gig-updated', onGig);
    socket.on('application-updated', onGig);
    return () => {
      socket.off('gig-created', onGig);
      socket.off('gig-updated', onGig);
      socket.off('application-updated', onGig);
      socket.disconnect();
    };
  }, []);

  // Ctrl/⌘K opens the command palette from anywhere.
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav onPalette={openPalette} />
      <div className="stripe-band" aria-hidden="true" />
      <main id="main" tabIndex={-1}>
        {/* E6 split-panel open: two panels wipe apart on every route change. */}
        <div key={location.pathname} className="split-wipe" aria-hidden="true">
          <div className="half left" />
          <div className="half right" />
        </div>
        <div key={`${location.pathname}-page`} className="page-enter">
          <Routes location={location}>
            <Route path="/" element={<Landing />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/gigs/:id" element={<GigDetail />} />
            <Route path="/my-gigs" element={<MyGigs />} />
            <Route path="/venue-desk" element={<VenueDesk />} />
            <Route path="/tonight" element={<Tonight />} />
            <Route path="/followed" element={<Followed />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '1.25rem' }}>GigDeck</p>
            <p className="foot-note">Live music gig booking — venues post slots, musicians swipe the deck, one act gets booked per gig. Demo data is seeded on first start and is labelled as demo data.</p>
          </div>
          <nav aria-label="Footer" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <Link to="/browse">Browse gigs</Link>
            <Link to="/tonight">Tonight</Link>
            <Link to="/login">Sign in</Link>
            <Link to="/register">Join</Link>
          </nav>
          <p style={{ margin: 0, fontSize: '0.875rem' }}>© 2026 Akhand</p>
        </div>
      </footer>
      <CommandPalette open={paletteOpen} onClose={closePalette} />
    </>
  );
}
