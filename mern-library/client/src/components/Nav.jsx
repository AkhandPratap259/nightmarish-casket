import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Nav() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  function signOut() {
    logout();
    setOpen(false);
    navigate('/');
  }

  return (
    <header className="site-nav">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="nav-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-seal" aria-hidden="true">栞</span>
          <span className="brand-name">Shiori</span>
          <span className="brand-sub">図書館 · library</span>
        </Link>
        <button
          className="nav-toggle"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '✕' : '☰'}
        </button>
        <nav className={open ? 'nav-links nav-links--open' : 'nav-links'} aria-label="Main">
          <NavLink to="/catalogue" onClick={() => setOpen(false)}>Catalogue</NavLink>
          {user && <NavLink to="/shelf" onClick={() => setOpen(false)}>My shelf</NavLink>}
          {user && user.role === 'librarian' && <NavLink to="/librarian" onClick={() => setOpen(false)}>Librarian</NavLink>}
          {user ? (
            <>
              <span className="nav-user">{user.name}</span>
              <button type="button" className="btn btn-ghost" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <NavLink to="/auth" className="btn btn-primary" onClick={() => setOpen(false)}>Sign in</NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
