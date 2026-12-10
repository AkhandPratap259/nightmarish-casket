import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import RideGauge from './RideGauge.jsx';
import { inr, fmtDate, fmtTime } from '../api.js';

// Card deck stack with swipe (B15 accent family, carried from the series):
// the top card is dragged or swiped. Swiping right saves the ride to the
// shortlist; swiping left passes. Buttons do the same for keyboard users.
export default function RideDeck({ rides, saved, onSave, onPass }) {
  const [top, setTop] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const startRef = useRef({ x: 0, y: 0 });
  const shown = rides.slice(top, top + 3);

  function act(dir) {
    const ride = rides[top];
    if (!ride) return;
    if (dir === 'right') onSave(ride);
    else onPass(ride);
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

  if (!rides.length) return <p className="empty">No rides match those filters yet — try widening the fare or the date.</p>;
  if (top >= rides.length) {
    return (
      <div className="deck-done">
        <p>That was the whole deck — {saved.length} ride{saved.length === 1 ? '' : 's'} on your shortlist.</p>
        <button type="button" className="btn" onClick={() => setTop(0)}>Shuffle the deck again</button>
      </div>
    );
  }
  return (
    <div className="deck">
      <div className="deck-stack">
        {shown.map((ride, i) => {
          const isTop = i === 0;
          const style = isTop
            ? { transform: `translate(${drag.x}px, ${drag.y * 0.35}px) rotate(${drag.x / 18}deg)`, zIndex: 10 }
            : { transform: `translateY(${i * 14}px) scale(${1 - i * 0.05})`, zIndex: 10 - i };
          return (
            <article
              key={ride._id}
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
                  <h3><Link to={`/rides/${ride._id}`}>{ride.origin} → {ride.destination}</Link></h3>
                  <p className="muted">{fmtDate(ride.date)} · {fmtTime(ride.departureTime)} · {ride.vehicle}</p>
                </div>
                <span className="deck-price">{inr(ride.pricePerSeat)}<small> / seat</small></span>
              </div>
              <p>{ride.description}</p>
              <div className="deck-gauge"><RideGauge score={ride.rideScore} compact /></div>
              <div className="deck-tags">
                <span className="tag">{ride.seatsLeft} seat{ride.seatsLeft === 1 ? '' : 's'} left</span>
                <span className="tag">{ride.distanceKm} km</span>
                <span className="tag">{ride.recurring}</span>
              </div>
            </article>
          );
        })}
      </div>
      <div className="deck-actions">
        <button type="button" className="btn ghost" onClick={() => act('left')} aria-label="Pass on this ride">✕ Pass</button>
        <span className="deck-count">{top + 1} / {rides.length}</span>
        <button type="button" className="btn" onClick={() => act('right')} aria-label="Save this ride to the shortlist">♥ Save</button>
      </div>
    </div>
  );
}
