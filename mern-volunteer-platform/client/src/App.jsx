import React, { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import Nav from './components/Nav.jsx';
import Landing from './pages/Landing.jsx';
import Opportunities from './pages/Opportunities.jsx';
import OpportunityDetail from './pages/OpportunityDetail.jsx';
import MyShifts from './pages/MyShifts.jsx';
import Impact from './pages/Impact.jsx';
import Organiser from './pages/Organiser.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';

const socket = io(undefined, { autoConnect: false });

export function getSocket() {
  return socket;
}

export default function App() {
  const location = useLocation();

  useEffect(() => {
    socket.connect();
    socket.emit('join');
    socket.on('shift-updated', (payload) => {
      window.dispatchEvent(new CustomEvent('kindred:refresh', { detail: payload }));
    });
    return () => {
      socket.off('shift-updated');
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav />
      <main id="main" tabIndex={-1}>
        {/* E3 slide-stack: each route slides in over the last one. */}
        <div key={location.pathname} className="page-enter">
          <Routes location={location}>
            <Route path="/" element={<Landing />} />
            <Route path="/opportunities" element={<Opportunities />} />
            <Route path="/opportunities/:id" element={<OpportunityDetail />} />
            <Route path="/my-shifts" element={<MyShifts />} />
            <Route path="/impact" element={<Impact />} />
            <Route path="/organiser" element={<Organiser />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
      <footer className="footer">
        <div className="wrap footer-inner">
          <div>
            <p className="serif" style={{ fontSize: '1.4rem', marginBottom: 2 }}>Kindred</p>
            <p className="small muted" style={{ margin: 0 }}>
              Neighbours helping neighbours. Hours are verified by organisers — never self-reported.
            </p>
            <p className="small muted" style={{ margin: '6px 0 0' }}>© 2026 Akhand</p>
          </div>
          <nav aria-label="Footer">
            <Link to="/opportunities">Opportunities</Link>
            <Link to="/my-shifts">My shifts</Link>
            <Link to="/impact">My impact</Link>
            <Link to="/login">Sign in</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
