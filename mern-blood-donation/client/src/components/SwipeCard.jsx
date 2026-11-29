import { useRef, useState } from 'react';

// Swipe right = respond, swipe left = dismiss. Works with touch and mouse
// pointer events; a plain tap still works (no swipe threshold crossed).
export default function SwipeCard({ children, onSwipeRight, onSwipeLeft, label }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const moved = useRef(false);

  function onPointerDown(e) {
    startX.current = e.clientX;
    moved.current = false;
    setDragging(true);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 6) moved.current = true;
    setOffset(dx);
  }
  function onPointerUp() {
    if (!dragging) return;
    setDragging(false);
    if (offset > 90) onSwipeRight?.();
    else if (offset < -90) onSwipeLeft?.();
    setOffset(0);
  }

  return (
    <div
      className="req-card"
      role="group"
      aria-label={label}
      style={{
        transform: `translateX(${offset}px) rotate(${offset * 0.02}deg)`,
        transition: dragging ? 'none' : 'transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
        background: offset > 40 ? 'rgba(201,242,221,0.85)' : offset < -40 ? 'rgba(255,214,224,0.85)' : undefined
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {children}
      <p className="muted" style={{ margin: '10px 0 0', fontSize: '0.8rem' }}>
        Swipe right to respond · swipe left to dismiss
      </p>
    </div>
  );
}
