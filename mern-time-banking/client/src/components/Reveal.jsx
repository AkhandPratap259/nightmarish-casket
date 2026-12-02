import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

// Circular reveal from the click point (E2): on every route change a
// full-screen overlay expands as a circle from where the user clicked.
let lastClick = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => {
    lastClick = { x: e.clientX, y: e.clientY };
  }, { passive: true });
}

export default function Reveal() {
  const location = useLocation();
  const [key, setKey] = useState(0);
  const [point, setPoint] = useState(lastClick);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setPoint(lastClick);
    setKey((k) => k + 1);
  }, [location.pathname]);

  if (key === 0) return null;
  return (
    <div
      key={key}
      className="reveal-overlay"
      aria-hidden="true"
      style={{ '--rx': `${point.x}px`, '--ry': `${point.y}px` }}
      onAnimationEnd={(e) => { e.currentTarget.style.display = 'none'; }}
    />
  );
}
