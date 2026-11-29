import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import Landing from './pages/Landing.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import SkyChart from './pages/SkyChart.jsx';
import Objects from './pages/Objects.jsx';
import ObjectDetail from './pages/ObjectDetail.jsx';
import Sessions from './pages/Sessions.jsx';
import Logbook from './pages/Logbook.jsx';
import Equipment from './pages/Equipment.jsx';

// Shared-element morph via the View Transitions API, with a plain fade fallback.
function TransitionRoutes() {
  const location = useLocation();
  useEffect(() => {
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => {});
    }
  }, [location.pathname]);
  return (
    <Routes location={location}>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/sky" element={<SkyChart />} />
      <Route path="/objects" element={<Objects />} />
      <Route path="/objects/:id" element={<ObjectDetail />} />
      <Route path="/sessions" element={<Sessions />} />
      <Route path="/logbook" element={<Logbook />} />
      <Route path="/equipment" element={<Equipment />} />
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <a className="skip-link" href="#main">Skip to main content</a>
      <Navbar />
      <TransitionRoutes />
      <footer className="footer"><div className="wrap">© 2026 Akhand · AstroLog — plan the night, log the sky.</div></footer>
    </BrowserRouter>
  );
}
