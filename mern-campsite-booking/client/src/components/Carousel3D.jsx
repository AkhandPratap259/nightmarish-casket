import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { inr } from '../api.js';

// CSS 3D carousel (D19): featured sites on a rotating ring. Buttons and
// keyboard arrows rotate it; auto-rotation pauses on hover and under
// reduced motion. Cards are links to the site detail page.
export default function Carousel3D({ sites }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = sites.length;
  useEffect(() => {
    if (paused || n < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % n), 5200);
    return () => clearInterval(t);
  }, [paused, n]);

  if (!n) return null;
  const angle = 360 / n;
  const radius = n <= 3 ? 260 : 340;
  return (
    <div
      className="carousel3d"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured dark-sky campsites"
    >
      <div className="carousel-scene">
        <div className="carousel-ring" style={{ transform: `translateZ(-${radius}px) rotateY(${-index * angle}deg)` }}>
          {sites.map((site, i) => (
            <article
              key={site._id}
              className={`carousel-card ${i === index ? 'active' : ''}`}
              style={{ transform: `rotateY(${i * angle}deg) translateZ(${radius}px)` }}
              aria-hidden={i !== index}
            >
              <Link to={`/sites/${site._id}`} tabIndex={i === index ? 0 : -1} aria-label={`${site.name}, ${site.location} — sky score ${site.sky.score}`}>
                <span className="carousel-score">{site.sky.score}<small>/100</small></span>
                <span className="carousel-bortle">Bortle {site.bortle}</span>
                <h3>{site.name}</h3>
                <p>{site.location}, {site.state} · {site.elevationM.toLocaleString('en-IN')} m</p>
                <span className="carousel-price">{inr(site.pricePerNight)} <small>/ night</small></span>
              </Link>
            </article>
          ))}
        </div>
      </div>
      <div className="carousel-controls">
        <button type="button" onClick={() => setIndex((index - 1 + n) % n)} aria-label="Previous featured site">← Prev</button>
        <span className="carousel-dots" aria-hidden="true">
          {sites.map((s, i) => <span key={s._id} className={i === index ? 'on' : ''} />)}
        </span>
        <button type="button" onClick={() => setIndex((index + 1) % n)} aria-label="Next featured site">Next →</button>
      </div>
    </div>
  );
}
