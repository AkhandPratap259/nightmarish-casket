import { NavLink, useNavigate } from 'react-router-dom';
import { isLoggedIn, setToken } from '../api.js';
export default function Navbar() {
  const navigate = useNavigate();
  const logged = isLoggedIn();
  return (
    <header className="navbar"><div className="navbar-inner">
      <NavLink className="logo" to="/">Astro<span>Log</span> ✦</NavLink>
      <nav className="nav-links" aria-label="Main navigation">
        <NavLink to="/sky">Sky Chart</NavLink>
        <NavLink to="/objects">Objects</NavLink>
        {logged && <><NavLink to="/dashboard">Dashboard</NavLink><NavLink to="/sessions">Sessions</NavLink><NavLink to="/logbook">Logbook</NavLink><NavLink to="/equipment">Equipment</NavLink></>}
        {!logged ? <NavLink to="/login">Sign in</NavLink> : <button className="btn btn-ghost" style={{minHeight:44}} onClick={() => { setToken(null); navigate('/'); }}>Sign out</button>}
      </nav>
    </div></header>
  );
}
