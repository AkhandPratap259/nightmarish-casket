import { Routes, Route, useLocation, Link } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import Landing from './pages/Landing.jsx';
import Browse from './pages/Browse.jsx';
import BookDetail from './pages/BookDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';
import Auth from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';
import { useAuth } from './context/AuthContext.jsx';

// Cross-zoom route transition (E4): each route enters with a zoom + fade
// in the project's fluid-liquid easing. The key remounts the page on
// navigation so the transition replays.
function Page({ children }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="route-enter">
      {children}
    </div>
  );
}

export default function App() {
  const { notice } = useAuth();
  return (
    <div className="app-shell">
      <Nav />
      <main id="main" className="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Page><Landing /></Page>} />
          <Route path="/catalogue" element={<Page><Browse /></Page>} />
          <Route path="/books/:id" element={<Page><BookDetail /></Page>} />
          <Route path="/shelf" element={<Page><Dashboard /></Page>} />
          <Route path="/librarian" element={<Page><Admin /></Page>} />
          <Route path="/auth" element={<Page><Auth /></Page>} />
          <Route path="*" element={<Page><NotFound /></Page>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="footer-inner">
          <p><span className="brand-seal" aria-hidden="true">栞</span> Shiori — a library management system. Loans run 14 days, with a 2-day grace window and a ₹5-a-day fine after that, capped at ₹500.</p>
          <p>© 2026 Akhand · Demo accounts: member@shiori.example / librarian@shiori.example</p>
          <p><Link to="/catalogue">Catalogue</Link> · <Link to="/shelf">My shelf</Link> · <Link to="/auth">Sign in</Link></p>
        </div>
      </footer>
      {notice && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast-seal" aria-hidden="true">印</span> {notice}
        </div>
      )}
    </div>
  );
}
