import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Toast from './components/Toast.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import DonorDashboard from './pages/DonorDashboard.jsx';
import Requests from './pages/Requests.jsx';
import RequestDetail from './pages/RequestDetail.jsx';
import Inventory from './pages/Inventory.jsx';
import Camps from './pages/Camps.jsx';
import Admin from './pages/Admin.jsx';

function Page({ children }) {
  const { pathname } = useLocation();
  // Re-mount on route change so the page-flip transition replays.
  return <main id="main" key={pathname} className="page wrap">{children}</main>;
}

export default function App() {
  const location = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Navbar />
      <Routes>
        <Route path="/" element={<Page><Landing /></Page>} />
        <Route path="/login" element={<Page><Login /></Page>} />
        <Route path="/register" element={<Page><Register /></Page>} />
        <Route path="/dashboard" element={<Page><DonorDashboard /></Page>} />
        <Route path="/requests" element={<Page><Requests /></Page>} />
        <Route path="/requests/:id" element={<Page><RequestDetail /></Page>} />
        <Route path="/inventory" element={<Page><Inventory /></Page>} />
        <Route path="/camps" element={<Page><Camps /></Page>} />
        <Route path="/admin" element={<Page><Admin /></Page>} />
        <Route path="*" element={<Page><h1>Page not found</h1><p>The page you asked for does not exist.</p></Page>} />
      </Routes>
      <footer className="footer">
        <div className="footer-inner">
          <strong>LifeDrop</strong> — volunteer blood donation coordination.
          <br /><span className="muted">© 2026 Akhand · Sample data is labelled wherever it appears.</span>
        </div>
      </footer>
      <Toast />
    </>
  );
}
