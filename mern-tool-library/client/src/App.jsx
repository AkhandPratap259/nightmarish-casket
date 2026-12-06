import React, { useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { authApi, setToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Tools from './pages/Tools.jsx';
import ToolDetail from './pages/ToolDetail.jsx';
import Loans from './pages/Loans.jsx';
import Repairs from './pages/Repairs.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Auth from './pages/Auth.jsx';

// D8 shared-element morph: internal navigations run inside a view transition
// when the API exists (and motion is allowed); plain navigation is the fallback.
function useViewTransitionNav() {
  const nav = useNavigate();
  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href]');
      if (!a || (a.target && a.target !== '_self')) return;
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      e.preventDefault();
      e.stopPropagation();
      const go = () => nav(href);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (document.startViewTransition && !reduced) document.startViewTransition(go);
      else go();
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [nav]);
}
export default function App() {
  const [user, setUser] = useState(null);
  const [feed, setFeed] = useState([]);
  const loc = useLocation();
  useViewTransitionNav();
  useEffect(() => { authApi.me().then(setUser).catch(() => setUser(null)); }, []);
  useEffect(() => {
    const socket = io('/', { path: '/socket.io' });
    socket.emit('join');
    socket.on('loan:approved', (d) => setFeed(f => [`Loan approved — ${d.tool}`, ...f].slice(0, 4)));
    socket.on('loan:returned', (d) => setFeed(f => [`A tool came back${d.lateDays ? `, ${d.lateDays} day(s) late (₹${d.fine} fine)` : ' on time'}`, ...f].slice(0, 4)));
    socket.on('repair:done', (d) => setFeed(f => [`Repair ${d.outcome}: ${d.item}`, ...f].slice(0, 4)));
    socket.on('tool:listed', (d) => setFeed(f => [`New on the shelves: ${d.name}`, ...f].slice(0, 4)));
    return () => socket.disconnect();
  }, []);
  function signOut() { setToken(null); setUser(null); }
  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to main content</a>
      <header className="topbar">
        <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">▮</span> ToolShed</Link>
        <nav aria-label="Main">
          <NavLink to="/tools">Shelves</NavLink>
          <NavLink to="/loans">My loans</NavLink>
          <NavLink to="/repairs">Repair Café</NavLink>
          <NavLink to="/dashboard">Shed desk</NavLink>
        </nav>
        <div className="auth-box">
          {user ? (<><span className="who">Hello, {user.name} <small>({user.role})</small></span><button type="button" className="btn small" onClick={signOut}>Sign out</button></>)
            : (<><Link className="btn small" to="/login">Sign in</Link><Link className="btn small primary" to="/register">Join</Link></>)}
        </div>
      </header>
      {feed.length > 0 && <div className="live-feed" role="status" aria-label="Live shed activity"><strong>LIVE //</strong> {feed[0]}</div>}
      <Routes key={loc.pathname}>
        <Route path="/" element={<Landing user={user} />} />
        <Route path="/tools" element={<Tools user={user} />} />
        <Route path="/tools/:id" element={<ToolDetail user={user} />} />
        <Route path="/loans" element={<Loans user={user} />} />
        <Route path="/repairs" element={<Repairs user={user} />} />
        <Route path="/dashboard" element={<Dashboard user={user} />} />
        <Route path="/login" element={<Auth mode="login" onAuth={setUser} />} />
        <Route path="/register" element={<Auth mode="register" onAuth={setUser} />} />
        <Route path="*" element={<main className="page" id="main" tabIndex={-1}><h1>That shelf doesn’t exist</h1><p>The page you asked for isn’t in the shed. <Link to="/tools">Back to the shelves</Link>.</p></main>} />
      </Routes>
      <footer className="footer">
        <p>ToolShed — borrow it, fix it, bring it back. A community tool library, not a shop.</p>
        <p>© 2026 Akhand</p>
      </footer>
    </div>
  );
}
