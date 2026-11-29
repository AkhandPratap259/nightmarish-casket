import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="site-nav">
      <a className="skip-link" href="#main">Skip to main content</a>
      <Link to="/" className="brand" aria-label="PawHaven home">
        <span className="brand-mark" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 32 32" fill="currentColor"><circle cx="11" cy="12" r="3.2" /><circle cx="21" cy="12" r="3.2" /><circle cx="7.5" cy="18" r="2.6" /><circle cx="24.5" cy="18" r="2.6" /><ellipse cx="16" cy="22" rx="5" ry="4" /></svg>
        </span>
        <span className="brand-word">PAW<span>HAVEN</span></span>
      </Link>
      <nav aria-label="Main navigation">
        <NavLink to="/browse">Browse pets</NavLink>
        <NavLink to="/match">Find my match</NavLink>
        <NavLink to="/foster">Foster</NavLink>
        {user && <NavLink to="/applications">My applications</NavLink>}
        {user?.role === 'shelter' && user?.shelter && <NavLink to={`/dashboard/${user.shelter}`}>Shelter dashboard</NavLink>}
      </nav>
      <div className="nav-actions">
        {user ? (
          <>
            <span className="nav-user">Hello, {user.name.split(' ')[0]}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
          </>
        ) : (
          <>
            <Link className="btn btn-ghost btn-sm" to="/login">Sign in</Link>
            <Link className="btn btn-gold btn-sm" to="/register">Join</Link>
          </>
        )}
      </div>
    </header>
  );
}
