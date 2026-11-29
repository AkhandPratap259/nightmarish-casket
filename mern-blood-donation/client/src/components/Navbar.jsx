import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link className="brand" to="/" aria-label="LifeDrop home">
          <span className="brand-drop" aria-hidden="true">♥</span> LifeDrop
        </Link>
        <nav className="nav-links" aria-label="Primary">
          <NavLink to="/requests">Requests</NavLink>
          <NavLink to="/inventory">Inventory</NavLink>
          <NavLink to="/camps">Camps</NavLink>
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          {user ? (
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => { logout(); navigate('/'); }}>
              Sign out ({user.name.split(' ')[0]})
            </button>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register">Join as donor</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
