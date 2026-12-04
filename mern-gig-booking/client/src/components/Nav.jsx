import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Nav({ onPalette }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  function handleLogout() {
    logout();
    close();
    navigate('/');
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link className="brand" to="/" onClick={close}>
          <span className="brand-disc" aria-hidden="true">♪</span>
          Gig<em>Deck</em>
        </Link>
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '✕ Close' : '☰ Menu'}
        </button>
        <nav id="main-nav" className={`nav-links${open ? ' open' : ''}`} aria-label="Main">
          <NavLink to="/browse" onClick={close}>Browse gigs</NavLink>
          <NavLink to="/tonight" onClick={close}>Tonight</NavLink>
          {user?.role === 'musician' && <NavLink to="/my-gigs" onClick={close}>My gigs</NavLink>}
          {(user?.role === 'venue' || user?.role === 'admin') && <NavLink to="/venue-desk" onClick={close}>Venue desk</NavLink>}
          {user && <NavLink to="/followed" onClick={close}>Followed</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" onClick={close}>Admin</NavLink>}
          <button type="button" className="btn small ghost nav-cta" onClick={() => { close(); onPalette(); }} aria-label="Open command palette (Control K)">
            ⌘K Search
          </button>
          {user ? (
            <>
              <span className="nav-user">{user.actName || user.name} · {user.role}</span>
              <button type="button" className="btn small ghost" onClick={handleLogout}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Sign in</NavLink>
              <NavLink to="/register" onClick={close}>Join</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
