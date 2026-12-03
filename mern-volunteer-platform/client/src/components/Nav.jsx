import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function LeafMark({ className }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#3d5a34" />
      <path d="M20 7c1.2 5-1.2 8.4-4.8 9.6 3.6 1.2 7.2 0 9.6-2.4 0 3.6-2.4 7.2-6 8.4 1.2 3.6 4.8 6 9.6 6-1.2-7.2-2.4-16.8-8.4-21.6z" fill="#f6f1e5" />
    </svg>
  );
}

export default function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link className="brand" to="/" aria-label="Kindred home">
          <LeafMark className="brand-mark" />
          <span className="brand-name">Kindred</span>
        </Link>
        <button
          className="btn ghost small menu-btn"
          type="button"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Close menu' : 'Menu'}
        </button>
        <nav id="main-nav" className={`nav-links${open ? ' open' : ''}`} aria-label="Main">
          <NavLink to="/opportunities" onClick={() => setOpen(false)}>Opportunities</NavLink>
          {user && <NavLink to="/my-shifts" onClick={() => setOpen(false)}>My shifts</NavLink>}
          {user && <NavLink to="/impact" onClick={() => setOpen(false)}>My impact</NavLink>}
          {user && user.role !== 'volunteer' && (
            <NavLink to="/organiser" onClick={() => setOpen(false)}>Organiser desk</NavLink>
          )}
          {!user && (
            <>
              <Link className="nav-menu-auth" to="/login" onClick={() => setOpen(false)}>Sign in</Link>
              <Link className="nav-menu-auth" to="/register" onClick={() => setOpen(false)}>Join in</Link>
            </>
          )}
          {user && (
            <button className="nav-menu-auth" type="button" onClick={() => { setOpen(false); handleLogout(); }}>Sign out</button>
          )}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <Link className="nav-avatar" to="/impact" aria-label={`${user.name} — my impact`}>
                {user.name.charAt(0).toUpperCase()}
              </Link>
              <button className="btn ghost small" type="button" onClick={handleLogout}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="btn ghost small" to="/login">Sign in</Link>
              <Link className="btn small" to="/register">Join in</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
