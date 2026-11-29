import { useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Nav from './components/Nav';
import Landing from './pages/Landing';
import Browse from './pages/Browse';
import PetDetail from './pages/PetDetail';
import MatchQuiz from './pages/MatchQuiz';
import MyApplications from './pages/MyApplications';
import Foster from './pages/Foster';
import Dashboard from './pages/Dashboard';
import Auth from './pages/Auth';
import PetArt from './components/PetArt';

function Curtain() {
  const location = useLocation();
  const [wipe, setWipe] = useState(false);
  const [first, setFirst] = useState(true);
  useEffect(() => {
    if (first) { setFirst(false); return; }
    setWipe(true);
    const t = setTimeout(() => setWipe(false), 600);
    return () => clearTimeout(t);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={`curtain ${wipe ? 'wipe' : ''}`} aria-hidden="true" />;
}

function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <div className="empty-state">
          <PetArt species="cat" size={100} />
          <h1>404 — THIS PET RAN OFF</h1>
          <p>The page you are looking for does not exist.</p>
          <p><a className="btn btn-gold" href="/">Back home</a></p>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <Curtain />
      <main id="main">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/pets/:id" element={<PetDetail />} />
          <Route path="/match" element={<MatchQuiz />} />
          <Route path="/applications" element={<MyApplications />} />
          <Route path="/foster" element={<Foster />} />
          <Route path="/dashboard/:id" element={<Dashboard />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container">
          <span>© 2026 Akhand</span>
          <span>PawHaven — adoption, foster care and honest match scores. Demo data only; no real animals are listed.</span>
        </div>
      </footer>
    </>
  );
}
