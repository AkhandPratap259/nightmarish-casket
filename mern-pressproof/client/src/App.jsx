import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { authApi, setToken } from './api';
import FrontPage from './pages/FrontPage';
import Desk from './pages/Desk';
import StoryDetail from './pages/StoryDetail';
import Claims from './pages/Claims';
import Auth from './pages/Auth';
import TipForm from './pages/TipForm';

function NotFound() {
  return (
    <div className="page-narrow">
      <h1 className="page-title">PAGE NOT FOUND</h1>
      <p className="state-msg">This page is not on file — it may have been spiked, or the address is wrong.</p>
      <p><Link to="/">Back to the front page</Link></p>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bleed, setBleed] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const first = useRef(true);

  useEffect(() => {
    authApi.me()
      .then((u) => setUser(u))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  // Ink-bleed route transition: a growing ink disc covers the page, then lifts.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const key = `${Date.now()}`;
    setBleed({ key, x: 50, y: 50 });
    const t = setTimeout(() => setBleed(null), 650);
    return () => clearTimeout(t);
  }, [location.pathname]);

  function signOut() {
    setToken(null);
    setUser(null);
    setMenuOpen(false);
    navigate('/');
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to the front page</a>
      {bleed && <div key={bleed.key} className="inkbleed" aria-hidden="true" />}
      <nav className="topnav" aria-label="Main">
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">PP</span>
          <span className="brand-name">PRESSPROOF</span>
          <span className="brand-sub">COMMUNITY NEWSROOM</span>
        </Link>
        <button
          className="menu-btn"
          aria-expanded={menuOpen}
          aria-controls="nav-links"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? 'CLOSE ✕' : 'MENU ☰'}
        </button>
        <div id="nav-links" className={`nav-links${menuOpen ? ' nav-links-open' : ''}`}>
          <NavLink to="/" end onClick={() => setMenuOpen(false)}>Front page</NavLink>
          <NavLink to="/claims" onClick={() => setMenuOpen(false)}>Fact-checks</NavLink>
          {user && ['reporter', 'editor', 'admin'].includes(user.role) && (
            <NavLink to="/desk" onClick={() => setMenuOpen(false)}>Newsroom desk</NavLink>
          )}
          <NavLink to="/tip" onClick={() => setMenuOpen(false)}>Send a tip</NavLink>
          {authReady && !user && <NavLink className="nav-cta" to="/login" onClick={() => setMenuOpen(false)}>Sign in</NavLink>}
          {user && (
            <>
              <span className="nav-user">{user.name} · {user.role}</span>
              <button className="btn btn-ink btn-small" onClick={signOut}>Sign out</button>
            </>
          )}
        </div>
      </nav>

      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<FrontPage />} />
          <Route path="/desk" element={<Desk user={user} />} />
          <Route path="/story/:id" element={<StoryDetail user={user} />} />
          <Route path="/claims" element={<Claims user={user} />} />
          <Route path="/tip" element={<TipForm user={user} />} />
          <Route path="/login" element={<Auth onAuth={setUser} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <p className="footer-brand">PRESSPROOF</p>
            <p>A community newsroom. Tips in, facts out — every story shows its evidence and its score.</p>
          </div>
          <div>
            <p><strong>THE DESK</strong></p>
            <p><Link to="/desk">Newsroom desk</Link><br /><Link to="/claims">Fact-check ledger</Link><br /><Link to="/tip">Send a tip</Link></p>
          </div>
          <div>
            <p><strong>THE RULES</strong></p>
            <p>Nothing is published until it is proved.<br />Failed checks are marked debunked in public.<br />Corrections stay on the story, dated.</p>
          </div>
        </div>
        <p className="footer-copy">© 2026 Akhand · PressProof is a demonstration newsroom — stories are seeded demo content, not real reporting.</p>
      </footer>
    </div>
  );
}
