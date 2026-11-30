import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import BookArt from '../components/BookArt.jsx';
import GooeyHero from '../components/GooeyHero.jsx';
import Marquee from '../components/Marquee.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const STEPS = [
  { no: '壱', title: 'Find a book', text: 'Search the catalogue by title, author or genre. Every copy on the shelf is live — availability is computed from real loans, not a stored flag.' },
  { no: '弐', title: 'Borrow for 14 days', text: 'Take up to three books at once. The due date, grace window and fine are all worked out by the lending engine, so nothing is a surprise.' },
  { no: '参', title: 'Reserve the queue', text: 'If every copy is out, join the queue. When a copy comes back the next reader gets a 48-hour pickup window, then the queue moves on.' },
  { no: '四', title: 'Earn your seals', text: 'Return on time, read across genres, finish five volumes — each milestone stamps a vermilion hanko seal onto your shelf.' }
];

export default function Landing() {
  const [books, setBooks] = useState([]);
  const [stamped, setStamped] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    api.books({ limit: 12 }).then((d) => setBooks(d.books)).catch(() => setBooks([]));
  }, []);

  const featured = books.find((b) => b.available > 0) || books[0];
  const titles = books.map((b) => `${b.title} — ${b.author}`);

  return (
    <div className="page page-landing">
      {/* Hero: split screen (B2 accent on this MIXUP day). */}
      <section className="hero-split">
        <div className="hero-copy">
          <p className="kicker"><span className="kicker-seal">印</span> A library that keeps its promises</p>
          <h1>
            Every book<br />
            leaves <em>a mark.</em>
          </h1>
          <p className="lede">
            Shiori is a working library system: a loan engine with fines and
            grace days, a reservation queue that promotes the next reader
            automatically, and reading-challenge seals stamped in vermilion.
          </p>
          <div className="hero-cta">
            <Link className="btn btn-primary btn-large" to="/catalogue">Browse the catalogue</Link>
            {user
              ? <Link className="btn btn-ghost btn-large" to="/shelf">Go to my shelf</Link>
              : <Link className="btn btn-ghost btn-large" to="/auth">Sign in to borrow</Link>}
          </div>
          <p className="hero-note">14-day loans · 2-day grace · ₹5 a day after that, capped at ₹500</p>
        </div>
        <div className="hero-art">
          <GooeyHero className="hero-goo" />
          <p className="vertical-text" aria-hidden="true">図書館</p>
          <button
            type="button"
            className={stamped ? 'hanko-stamp hanko-stamp--stamped' : 'hanko-stamp'}
            onClick={() => setStamped((v) => !v)}
            aria-pressed={stamped}
            aria-label="Stamp the vermilion seal to reveal today's featured book"
          >
            <span className="hanko-kanji">栞</span>
            <span className="hanko-label">{stamped ? 'Stamped' : 'Stamp the seal'}</span>
          </button>
          {stamped && featured && (
            <div className="featured-reveal" role="status">
              <BookArt book={featured} />
              <div>
                <p className="featured-kicker">Today&apos;s featured book</p>
                <p className="featured-title">{featured.title}</p>
                <p className="featured-author">{featured.author} · {featured.year}</p>
                <Link className="btn btn-primary" to={`/books/${featured._id}`}>See the book</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {titles.length > 0 && <Marquee items={titles} className="landing-marquee" />}

      {/* How borrowing works: the timeline spine (B11 primary). */}
      <section className="spine-section">
        <div className="section-head">
          <h2>How borrowing works</h2>
          <p className="section-sub">Four steps, each one enforced by the server — not by trust.</p>
        </div>
        <ol className="timeline-spine">
          {STEPS.map((s) => (
            <li key={s.no} className="spine-item">
              <span className="spine-dot" aria-hidden="true">{s.no}</span>
              <div className="spine-card">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Featured shelf: torn-paper cards over the washi ground. */}
      <section className="shelf-section">
        <div className="section-head">
          <h2>From the shelves</h2>
          <p className="section-sub">Twelve public-domain classics, live availability on every card.</p>
        </div>
        {books.length === 0 ? (
          <div className="empty-state">
            <p className="empty-mark">—</p>
            <p>The shelves are being dusted. Try again in a moment.</p>
          </div>
        ) : (
          <div className="book-grid">
            {books.slice(0, 6).map((b) => (
              <article key={b._id} className="book-card">
                <Link to={`/books/${b._id}`} className="book-card-link" aria-label={`${b.title} by ${b.author}`}>
                  <BookArt book={b} />
                  <span className={`avail-badge ${b.available > 0 ? 'avail-badge--yes' : 'avail-badge--no'}`}>
                    {b.available > 0 ? `${b.available} on the shelf` : `Queue of ${b.queue}`}
                  </span>
                </Link>
                <h3><Link to={`/books/${b._id}`}>{b.title}</Link></h3>
                <p className="book-meta">{b.author} · {b.year}</p>
              </article>
            ))}
          </div>
        )}
        <p className="section-more"><Link to="/catalogue">See all twelve titles →</Link></p>
      </section>

      {/* Seals preview. */}
      <section className="seals-section">
        <div className="section-head">
          <h2>Seals worth earning</h2>
          <p className="section-sub">Milestones are stamped, not claimed — the server awards them.</p>
        </div>
        <div className="seal-row">
          {[
            ['初', 'First Page', 'Borrow a first book'],
            ['五', 'Five Volumes', 'Return five books'],
            ['旅', 'Genre Traveller', 'Three genres in thirty days'],
            ['守', 'Promise Keeper', 'Three returns on time']
          ].map(([kanji, name, text]) => (
            <div key={kanji} className="seal-preview">
              <span className="seal-stamp" aria-hidden="true">{kanji}</span>
              <h3>{name}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
