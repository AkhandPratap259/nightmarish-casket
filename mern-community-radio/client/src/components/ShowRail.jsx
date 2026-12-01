import { useRef } from 'react';

// Horizontal scroll rail of show cards (layout B3). Arrow buttons scroll
// by one card; the rail itself is swipeable on touch.
export default function ShowRail({ shows = [], onSelect, emptyText = 'No shows on this rail yet.' }) {
  const railRef = useRef(null);

  function scrollBy(dir) {
    const rail = railRef.current;
    if (!rail) return;
    rail.scrollBy({ left: dir * 320, behavior: 'smooth' });
  }

  if (!shows.length) return <p className="empty-note">{emptyText}</p>;

  return (
    <div className="rail-shell">
      <div className="rail" ref={railRef} role="list" aria-label="Shows">
        {shows.map((show) => (
          <article className="rail-card" key={show._id} role="listitem">
            <div className="rail-card-top">
              <span className="rail-day">{show.dayName || ''}</span>
              <span className="rail-slot">{show.slot}</span>
            </div>
            <h3 className="rail-title">{show.title}</h3>
            <p className="rail-presenter">{show.presenterName}</p>
            <p className="rail-genre">{show.genre}</p>
            {show.description && <p className="rail-desc">{show.description}</p>}
            {onSelect && (
              <button className="btn btn-ghost btn-small" onClick={() => onSelect(show)}>
                Open show →
              </button>
            )}
          </article>
        ))}
      </div>
      <div className="rail-controls">
        <button className="btn btn-ghost" onClick={() => scrollBy(-1)} aria-label="Scroll shows left">← Prev</button>
        <span className="rail-hint">drag or swipe the rail</span>
        <button className="btn btn-ghost" onClick={() => scrollBy(1)} aria-label="Scroll shows right">Next →</button>
      </div>
    </div>
  );
}
