import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import SkyGauge from './SkyGauge.jsx';
import { inr } from '../api.js';

// Card deck stack with swipe (B15): the top card is dragged or swiped.
// Swiping right saves the site to the shortlist; swiping left passes.
// Buttons do the same for keyboard and touch users who prefer taps.
export default function SiteDeck({ sites, saved, onSave, onPass }) {
  const [top, setTop] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const startRef = useRef({ x: 0, y: 0 });
  const shown = sites.slice(top, top + 3);

  function act(dir) {
    const site = sites[top];
    if (!site) return;
    if (dir === 'right') onSave(site);
    else onPass(site);
    setDrag({ x: 0, y: 0, active: false });
    setTop((t) => t + 1);
  }
  function onPointerDown(e) {
    startRef.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0, active: true });
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!drag.active) return;
    setDrag({ x: e.clientX - startRef.current.x, y: e.clientY - startRef.current.y, active: true });
  }
  function onPointerUp() {
    if (!drag.active) return;
    if (drag.x > 90) act('right');
    else if (drag.x < -90) act('left');
    else setDrag({ x: 0, y: 0, active: false });
  }

  if (!sites.length) return <p className="empty">No campsites match those filters yet — try widening the price or the sky.</p>;
  if (top >= sites.length) {
    return (
      <div className="deck-done">
        <p>That was the whole deck — {saved.length} site{saved.length === 1 ? '' : 's'} on your shortlist.</p>
        <button type="button" className="btn" onClick={() => setTop(0)}>Shuffle the deck again</button>
      </div>
    );
  }
  return (
    <div className="deck">
      <div className="deck-stack">
        {shown.map((site, i) => {
          const isTop = i === 0;
          const style = isTop
            ? { transform: `translate(${drag.x}px, ${drag.y * 0.35}px) rotate(${drag.x / 18}deg)`, zIndex: 10 }
            : { transform: `translateY(${i * 14}px) scale(${1 - i * 0.05})`, zIndex: 10 - i };
          return (
            <article
              key={site._id}
              className={`deck-card ${isTop ? 'top' : ''}`}
              style={style}
              onPointerDown={isTop ? onPointerDown : undefined}
              onPointerMove={isTop ? onPointerMove : undefined}
              onPointerUp={isTop ? onPointerUp : undefined}
              aria-hidden={!isTop}
            >
              {isTop && drag.x > 40 && <span className="deck-stamp save">SAVE</span>}
              {isTop && drag.x < -40 && <span className="deck-stamp pass">PASS</span>}
              <div className="deck-card-top">
                <div>
                  <h3><Link to={`/sites/${site._id}`}>{site.name}</Link></h3>
                  <p className="muted">{site.location}, {site.state} · {site.elevationM.toLocaleString('en-IN')} m · Bortle {site.bortle}</p>
                </div>
                <span className="deck-price">{inr(site.pricePerNight)}<small> / night</small></span>
              </div>
              <p>{site.description}</p>
              <div className="deck-gauge"><SkyGauge sky={site.sky} compact /></div>
              <div className="deck-tags">{site.amenities.slice(0, 4).map((a) => <span key={a} className="tag">{a}</span>)}</div>
            </article>
          );
        })}
      </div>
      <div className="deck-actions">
        <button type="button" className="btn ghost" onClick={() => act('left')} aria-label="Pass on this site">✕ Pass</button>
        <span className="deck-count">{top + 1} / {sites.length}</span>
        <button type="button" className="btn" onClick={() => act('right')} aria-label="Save this site to the shortlist">♥ Save</button>
      </div>
    </div>
  );
}
