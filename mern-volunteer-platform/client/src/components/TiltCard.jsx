import React, { useRef, useState } from 'react';

// D5 — 3D tilt card with depth layers. On touch devices the tilt is
// skipped and the card gets a press scale instead (see CSS :active).
export default function TiltCard({ children, className = '' }) {
  const ref = useRef(null);
  const [style, setStyle] = useState({});

  function onMove(e) {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setStyle({ transform: `rotateY(${px * 7}deg) rotateX(${py * -7}deg) translateZ(0)` });
  }

  function onLeave() {
    setStyle({ transform: 'rotateY(0deg) rotateX(0deg)' });
  }

  return (
    <div className={`tilt ${className}`}>
      <div
        ref={ref}
        className="tilt-inner"
        style={style}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        {children}
      </div>
    </div>
  );
}
