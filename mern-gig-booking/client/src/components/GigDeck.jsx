import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, formatRupees, formatTime } from '../api';
import RadialMenu from './RadialMenu.jsx';

const ART = [
  { bg: 'linear-gradient(135deg, #ffd6c2, #ffe9f0)', ink: '#14213d' },
  { bg: 'linear-gradient(135deg, #b7e4c7, #d9f2e2)', ink: '#14213d' },
  { bg: 'linear-gradient(135deg, #bde0fe, #e0cffc)', ink: '#14213d' },
  { bg: 'linear-gradient(135deg, #fff3c4, #ffd6c2)', ink: '#14213d' }
];

// B15 Card deck stack with swipe. Drag right = apply, drag left = pass.
// Pointer events drive the drag; buttons cover keyboard and touch users.
export default function GigDeck({ gigs, matchByGig, onApply, onPass, onSave, onFollowVenue }) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(null);
  const [fly, setFly] = useState(null);
  const [stamped, setStamped] = useState(false);
  const [radial, setRadial] = useState(null);
  const [longPressTimer, setLongPressTimer] = useState(null);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startY = useRef(0);

  useEffect(() => { setIndex(0); }, [gigs]);

  const current = gigs[index];
  const rest = gigs.slice(index + 1, index + 3);

  function advance(direction) {
    const gig = gigs[index];
    if (!gig) return;
    setFly(direction);
    if (direction === 'right') {
      setStamped(true);
      setTimeout(() => {
        setStamped(false);
        setFly(null);
        setIndex((i) => i + 1);
        onApply(gig);
      }, 520);
    } else {
      setTimeout(() => {
        setFly(null);
        setIndex((i) => i + 1);
        onPass(gig);
      }, 380);
    }
  }

  function onPointerDown(e) {
    if (e.target.closest('button, a')) return;
    dragging.current = true;
    startX.current = e.clientX;
    startY.current = e.clientY;
    setDrag({ x: 0, y: 0 });
    const timer = setTimeout(() => {
      setRadial({ x: e.clientX, y: e.clientY, gig: current });
    }, 550);
    setLongPressTimer(timer);
  }

  function onPointerMove(e) {
    if (!dragging.current) return;
    const dx = e.clientX - startX.current;
    const dy = e.clientY - startY.current;
    if (Math.abs(dx) > 12 && longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
    }
    setDrag({ x: dx, y: dy });
  }

  function onPointerUp() {
    if (longPressTimer) { clearTimeout(longPressTimer); setLongPressTimer(null); }
    if (!dragging.current) return;
    dragging.current = false;
    if (drag && Math.abs(drag.x) > 110) {
      advance(drag.x > 0 ? 'right' : 'left');
    } else {
      setDrag(null);
    }
  }

  function onContextMenu(e) {
    e.preventDefault();
    setRadial({ x: e.clientX, y: e.clientY, gig: current });
  }

  function handleRadial(action) {
    const gig = radial?.gig;
    if (!gig) return;
    if (action === 'apply') advance('right');
    if (action === 'save') onSave?.(gig);
    if (action === 'details') window.location.assign(`/gigs/${gig.id || gig._id}`);
    if (action === 'follow') onFollowVenue?.(gig);
  }

  if (!current) {
    return (
      <div className="empty">
        <p className="display">Deck cleared.</p>
        <p>You have seen every open gig that matches the filters. Check back soon — venues post new slots all week.</p>
        <Link className="btn primary" to="/tonight">See tonight&rsquo;s board</Link>
      </div>
    );
  }

  const art = ART[index % ART.length];
  const match = matchByGig?.[current.id || current._id];
  const dragStyle = drag && (drag.x !== 0 || drag.y !== 0)
    ? { transform: `translate(${drag.x}px, ${drag.y * 0.4}px) rotate(${drag.x * 0.06}deg)` }
    : undefined;

  return (
    <div>
      <p className="deck-progress" aria-live="polite">
        Card {index + 1} of {gigs.length} · {gigs.length - index - 1} left in the deck
      </p>
      <div className="deck-stage">
        {rest.map((g, i) => (
          <div key={g.id || g._id} className={`deck-card under-${i + 1}`} aria-hidden="true">
            <div className="clay" style={{ height: '100%' }}>
              <span className="gig-genre">{g.genre}</span>
              <h3>{g.title}</h3>
              <p className="gig-meta">{g.venue?.name} · {g.city}</p>
            </div>
          </div>
        ))}
        <article
          className={`deck-card${fly === 'right' ? ' fly-right' : fly === 'left' ? ' fly-left' : ''}`}
          style={dragStyle}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { dragging.current = false; setDrag(null); }}
          onContextMenu={onContextMenu}
          aria-label={`Gig card: ${current.title}`}
        >
          <div className="clay" style={{ height: '100%', position: 'relative' }}>
            <div className={`deck-stamp${stamped ? ' show' : ''}`} aria-hidden="true">BOOKED →</div>
            <div className="deck-art" style={{ background: art.bg }}>
              <div className="eq" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
              <div className="vinyl" aria-hidden="true" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <span className="gig-genre">{current.genre}</span>
                <h3 style={{ fontSize: '1.6rem' }}>{current.title}</h3>
              </div>
              {match && (
                <span className="score-bug" title={`Match score ${match.score} out of 100`}>
                  <span className="bug-label">MATCH</span>
                  <span className={`bug-score${match.score >= 75 ? ' hot' : match.score >= 55 ? ' warm' : ' cool'}`}>{match.score}</span>
                </span>
              )}
            </div>
            <p className="gig-meta">
              <b>{current.venue?.name}</b> · {current.venue?.stage || current.stage}<br />
              {formatDate(current.date)} · {formatTime(current.startMin)} – {formatTime(current.endMin)} · {current.city}
            </p>
            <p>{current.description}</p>
            <p>
              <span className="gig-fee">{formatRupees(current.feeOffered)}</span>{' '}
              <span className="gig-meta">offered · capacity {current.capacity}</span>
            </p>
            <div className="card-foot">
              <span className={`status-pill ${current.status}`}>{current.status}</span>
              <button
                type="button"
                className="btn small ghost"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setRadial({ x: r.left + r.width / 2, y: r.top, gig: current });
                }}
                aria-label="Open quick actions for this gig"
              >
                ✦ Quick actions
              </button>
            </div>
          </div>
        </article>
      </div>
      <div className="deck-controls">
        <button type="button" className="btn ghost" onClick={() => advance('left')} aria-label="Pass on this gig">← Pass</button>
        <Link className="btn ink" to={`/gigs/${current.id || current._id}`}>Details</Link>
        <button type="button" className="btn primary" onClick={() => advance('right')} aria-label="Apply to this gig">Apply →</button>
      </div>
      <p className="deck-hint">Drag the card right to apply, left to pass — or use the buttons. Long-press (or right-click) a card for quick actions.</p>
      {radial && (
        <RadialMenu
          x={radial.x}
          y={radial.y}
          onAction={handleRadial}
          onClose={() => setRadial(null)}
        />
      )}
    </div>
  );
}
