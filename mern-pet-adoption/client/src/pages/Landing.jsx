import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import PetCard from '../components/PetCard';
import Carousel3D from '../components/Carousel3D';
import PetArt from '../components/PetArt';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { user, token } = useAuth();
  const [pets, setPets] = useState([]);
  const [favs, setFavs] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const heroRef = useRef(null);

  useEffect(() => {
    api.listPets()
      .then((list) => setPets(list))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (token) api.listFavourites(token).then(setFavs).catch(() => {});
    else setFavs([]);
  }, [token]);

  function onPointerMove(e) {
    const el = heroRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }

  async function toggleFav(pet) {
    if (!token) return;
    const isFav = favs.some((f) => f._id === pet._id);
    try {
      if (isFav) { await api.removeFavourite(token, pet._id); setFavs(favs.filter((f) => f._id !== pet._id)); }
      else { await api.addFavourite(token, pet._id); setFavs([...favs, pet]); }
    } catch (e) { setError(e.message); }
  }

  const featured = pets.slice(0, 5);
  const latest = pets.slice(0, 6);

  return (
    <>
      <section className="hero" ref={heroRef} onPointerMove={onPointerMove} aria-labelledby="hero-title">
        <div className="hero-spotlight" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Adoption · Foster · Match</p>
            <h1 id="hero-title">FIND THE ONE WHO FINDS YOU.</h1>
            <p className="lede">
              PawHaven connects shelters with adopters. Take the lifestyle quiz and our match
              engine scores every pet for your home — factor by factor, with nothing hidden.
            </p>
            <div className="hero-cta">
              <Link className="btn btn-gold btn-lg" to="/match">Take the match quiz</Link>
              <Link className="btn btn-ghost btn-lg" to="/browse">Browse pets</Link>
            </div>
            <div className="hero-stats" aria-label="Live shelter figures">
              <div><b>{pets.length || '—'}</b><span>pets waiting</span></div>
              <div><b>{new Set(pets.map((p) => p.shelter?._id)).size || '—'}</b><span>shelters</span></div>
              <div><b>100</b><span>match factors explained</span></div>
            </div>
          </div>
          <div className="hero-collage" aria-hidden="true">
            <div className="collage-layer collage-a">
              <PetArt species="dog" size={96} />
              <div><strong>Bruno</strong><small>Indie · 1y 6m · playful</small></div>
            </div>
            <div className="collage-layer collage-b">
              <PetArt species="cat" size={88} />
              <div><strong>Milo</strong><small>Shorthair · 8 mo · curious</small></div>
            </div>
            <div className="collage-layer collage-c">
              <div><b>ADOPT<br />DON'T<br />SHOP</b></div>
            </div>
          </div>
        </div>
      </section>

      <section className="carousel-section" aria-labelledby="featured-title">
        <div className="container">
          <p className="eyebrow">Featured pets</p>
          <h2 id="featured-title">THE GOLD-RIMMED CAROUSEL</h2>
          <p className="lede">Spin through the pets shelters are spotlighting this week. The carousel turns in mechanical steps — use the buttons or swipe on touch.</p>
          {loading && <div className="loading-state" role="status">Loading featured pets…</div>}
          {error && <p className="status status-error" role="alert">{error}</p>}
          {!loading && !error && <Carousel3D pets={featured} />}
        </div>
      </section>

      <section className="section" aria-labelledby="latest-title">
        <div className="container">
          <p className="eyebrow">Newest arrivals</p>
          <h2 id="latest-title">WAITING FOR A HOME</h2>
          <hr className="gold-rule" />
          {loading && <div className="loading-state" role="status">Loading pets…</div>}
          {!loading && !latest.length && (
            <div className="empty-state"><PetArt species="cat" size={90} /><p>No pets listed yet. Shelters can add the first listing.</p></div>
          )}
          <div className="masonry">
            {latest.map((pet, i) => (
              <PetCard key={pet._id} pet={pet} index={i} fav={favs.some((f) => f._id === pet._id)} onToggleFav={user ? toggleFav : null} />
            ))}
          </div>
          <p style={{ marginTop: '1.4rem' }}><Link className="btn btn-ghost" to="/browse">See all pets →</Link></p>
        </div>
      </section>

      <section className="section" aria-labelledby="how-title">
        <div className="container">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title">THREE STEPS, NO SURPRISES</h2>
          <div className="stat-grid" style={{ marginTop: '1.4rem' }}>
            <div className="stat-card"><b>01</b><span>Take the quiz — home, routine, experience</span></div>
            <div className="stat-card"><b>02</b><span>Read your match scores, factor by factor</span></div>
            <div className="stat-card"><b>03</b><span>Apply, meet, home check — tracked at every stage</span></div>
          </div>
          <p className="lede">Not ready to adopt? Foster instead — short stays with shelter approval, listed on the Foster page.</p>
        </div>
      </section>
    </>
  );
}
