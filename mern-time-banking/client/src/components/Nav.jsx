import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Star({ className, style }) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
    </svg>
  );
}

export default function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="nav">
      <div className="wrap nav-inner">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true"><Star /></span>
          HourHive
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/offers">Offers</NavLink>
          <NavLink to="/requests">Requests</NavLink>
          {user && <NavLink to="/exchanges">My exchanges</NavLink>}
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user && ['coordinator', 'admin'].includes(user.role) && <NavLink to="/admin">Hive desk</NavLink>}
        </nav>
        <div className="nav-right">
          {user ? (
            <>
              <span className="credit-pill" title="Your spendable time credits">
                <span className="dot" aria-hidden="true" />
                {user.credits} hrs
                {user.creditsReserved > 0 && <span style={{ opacity: 0.65 }}>· {user.creditsReserved} held</span>}
              </span>
              <span className="meta" style={{ fontWeight: 700 }}>{user.name.split(' ')[0]}</span>
              <button className="btn btn-sm btn-ghost" type="button" onClick={handleLogout}>Sign out</button>
            </>
          ) : (
            <>
              <Link className="btn btn-sm btn-ghost" to="/login">Sign in</Link>
              <Link className="btn btn-sm btn-primary" to="/register">Join the hive</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
