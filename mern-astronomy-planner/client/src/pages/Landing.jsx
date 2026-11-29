import { Link } from 'react-router-dom';
import ScrambleHeading from '../components/ScrambleHeading.jsx';
import Starfield from '../components/Starfield.jsx';
import OrbitScrub from '../components/OrbitScrub.jsx';
import { FEATURES, HOW_IT_WORKS } from '../data/content.js';

export default function Landing() {
  return (
    <main className="page wrap" id="main">
      <section className="hero curtain" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">Observatory space · Synthwave horizon</p>
          <ScrambleHeading text="Tonight, know what the sky will give you." level={1} />
          <p className="lede">AstroLog scores every celestial object for your date and latitude — real moon-phase maths, magnitude and season — then helps you plan the session and log what you actually saw.</p>
          <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap', marginTop: '1.2rem' }}>
            <Link className="btn btn-primary" to="/sky">Check tonight&rsquo;s sky</Link>
            <Link className="btn" to="/objects">Browse the catalogue</Link>
          </div>
          <OrbitScrub />
        </div>
        <div className="hero-visual">
          <Starfield height={260} />
          <div className="card orbit-card overlap">
            <p className="eyebrow">Tonight&rsquo;s best bet</p>
            <h2 style={{ fontSize: '1.5rem' }}>M31 · Andromeda Galaxy</h2>
            <p className="lede">Mag 3.4 · Andromeda · best in October. A naked-eye smudge under dark skies; a spiral in the eyepiece.</p>
            <Link className="btn btn-magenta" to="/objects">See all objects →</Link>
          </div>
          <div className="sun-strip" aria-hidden="true" />
        </div>
      </section>

      <section aria-labelledby="features-title" style={{ marginTop: '3rem' }}>
        <h2 id="features-title">Everything a night needs, in one place</h2>
        <div className="masonry">
          {FEATURES.map((f, i) => (
            <article className="card" key={f.title}>
              <p className="eyebrow">0{i + 1}</p>
              <h3>{f.title}</h3>
              <p className="lede">{f.text}</p>
            </article>
          ))}
          <article className="card" style={{ borderColor: 'rgba(255,46,136,.5)' }}>
            <h3>Start with the demo</h3>
            <p className="lede">Sign in as demo@astrolog.example to see seeded sessions, logs and equipment.</p>
            <Link className="btn btn-primary" to="/login">Try the demo →</Link>
          </article>
        </div>
      </section>

      <section aria-labelledby="how-title" style={{ marginTop: '3rem' }}>
        <h2 id="how-title">How a night works</h2>
        <div className="how-steps">
          {HOW_IT_WORKS.map((s) => (
            <article className="card" key={s.step}><p className="step-num">{s.step}</p><h3>{s.title}</h3><p className="lede">{s.text}</p></article>
          ))}
        </div>
      </section>
    </main>
  );
}
