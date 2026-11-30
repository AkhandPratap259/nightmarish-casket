import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import BookArt from '../components/BookArt.jsx';

export default function Browse() {
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState('title');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.genres().then(setGenres).catch(() => setGenres([]));
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    api.books({ q: q || undefined, genre: genre || undefined, available: availableOnly || undefined, sort })
      .then((d) => {
        if (!alive) return;
        setBooks(d.books);
        setTotal(d.total);
        setError('');
      })
      .catch((e) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [q, genre, availableOnly, sort]);

  return (
    <div className="page page-browse">
      <div className="page-head">
        <h1>Catalogue</h1>
        <p className="page-sub">{total} {total === 1 ? 'title' : 'titles'} on the shelves · availability is live</p>
      </div>

      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="filter-field">
          <span>Search</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Title or author…"
            aria-label="Search by title or author"
          />
        </label>
        <label className="filter-field">
          <span>Genre</span>
          <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filter by genre">
            <option value="">All genres</option>
            {genres.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label className="filter-field">
          <span>Sort</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort catalogue">
            <option value="title">Title A–Z</option>
            <option value="author">Author A–Z</option>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <label className="filter-check">
          <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} />
          <span>On the shelf only</span>
        </label>
      </form>

      {loading && (
        <div className="skeleton-grid" aria-label="Loading catalogue">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton-card" />)}
        </div>
      )}
      {error && <div className="error-state" role="alert">Could not load the catalogue: {error}</div>}
      {!loading && !error && books.length === 0 && (
        <div className="empty-state">
          <p className="empty-mark">—</p>
          <p>No books match that search. Try another title, author or genre.</p>
          <button type="button" className="btn btn-ghost" onClick={() => { setQ(''); setGenre(''); setAvailableOnly(false); }}>Clear the search</button>
        </div>
      )}
      {!loading && !error && books.length > 0 && (
        <div className="book-grid">
          {books.map((b) => (
            <article key={b._id} className="book-card">
              <Link to={`/books/${b._id}`} className="book-card-link" aria-label={`${b.title} by ${b.author}`}>
                <BookArt book={b} />
                <span className={`avail-badge ${b.available > 0 ? 'avail-badge--yes' : 'avail-badge--no'}`}>
                  {b.available > 0 ? `${b.available} on the shelf` : `Queue of ${b.queue}`}
                </span>
              </Link>
              <h3><Link to={`/books/${b._id}`}>{b.title}</Link></h3>
              <p className="book-meta">{b.author} · {b.year} · {b.genre}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
