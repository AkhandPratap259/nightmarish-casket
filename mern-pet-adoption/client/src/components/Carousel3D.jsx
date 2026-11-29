import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PetArt from './PetArt';
import { formatAge } from '../api';

// Featured pets on a CSS 3D carousel: cards sit on a rotating ring and
// snap to the front in mechanical steps. Swipe on touch, buttons + arrows
// on desktop. Auto-advances every 6s, paused on hover/focus.
export default function Carousel3D({ pets }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = pets.length;
  const [touchX, setTouchX] = useState(null);

  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % n), 6000);
    return () => clearInterval(t);
  }, [paused, n]);

  if (!n) return null;
  const angle = 360 / n;
  const radius = n > 4 ? 300 : 230;

  return (
    <div
      className="carousel3d"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        if (dx < -40) setIndex((i) => (i + 1) % n);
        else if (dx > 40) setIndex((i) => (i - 1 + n) % n);
        setTouchX(null);
      }}
    >
      <div className="carousel3d-stage" style={{ transform: `rotateY(${-index * angle}deg)` }}>
        {pets.map((pet, i) => (
          <article key={pet._id} className="carousel3d-card" style={{ transform: `rotateY(${i * angle}deg) translateZ(${radius}px)` }}>
            <PetArt species={pet.species} size={110} />
            <h3>{pet.name}</h3>
            <p>{pet.breed} · {formatAge(pet.ageMonths)}</p>
            <Link className="btn btn-gold btn-sm" to={`/pets/${pet._id}`}>Meet {pet.name}</Link>
          </article>
        ))}
      </div>
      <div className="carousel3d-controls">
        <button type="button" className="btn btn-ghost" onClick={() => setIndex((i) => (i - 1 + n) % n)} aria-label="Previous featured pet">‹ Prev</button>
        <span className="carousel3d-count" aria-live="polite">{index + 1} / {n}</span>
        <button type="button" className="btn btn-ghost" onClick={() => setIndex((i) => (i + 1) % n)} aria-label="Next featured pet">Next ›</button>
      </div>
    </div>
  );
}
