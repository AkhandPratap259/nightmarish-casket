import React, { useRef, useState } from 'react';
// D5 3D tilt card with depth layers: pointer position tilts the card while
// children marked .tilt-layer-1/2 float at different translateZ depths.
export default function TiltCard({ children, className = '' }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const ref = useRef(null);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function onMove(e) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (!rect.width) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Math.max(-5, Math.min(5, -py * 9)), ry: Math.max(-7, Math.min(7, px * 11)) });
  }
  return (
    <div
      ref={ref}
      className={`tilt-inner ${className}`}
      style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
      onPointerMove={onMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      {children}
    </div>
  );
}
