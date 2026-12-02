import React, { useEffect, useRef, useState } from 'react';

// Scroll-scrubbed SVG path: the winding line draws itself as the reader
// scrolls through the section, tracking real scroll progress.
export default function ScrollPath() {
  const stageRef = useRef(null);
  const pathRef = useRef(null);
  const [length, setLength] = useState(1200);

  useEffect(() => {
    const path = pathRef.current;
    if (path) setLength(path.getTotalLength());
  }, []);

  useEffect(() => {
    let raf = 0;
    function update() {
      const stage = stageRef.current;
      const path = pathRef.current;
      if (!stage || !path) return;
      const rect = stage.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (rect.height + vh * 0.4)));
      path.style.strokeDashoffset = String(length * (1 - progress));
    }
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [length]);

  return (
    <div className="path-stage" ref={stageRef} aria-hidden="true">
      <svg className="path-svg" viewBox="0 0 1000 120" fill="none" preserveAspectRatio="none">
        <path
          d="M10 90 C 120 20, 220 110, 330 60 S 560 10, 660 70 S 880 110, 990 40"
          stroke="rgba(27,20,48,0.15)" strokeWidth="3" strokeDasharray="1 10" strokeLinecap="round"
        />
        <path
          ref={pathRef}
          d="M10 90 C 120 20, 220 110, 330 60 S 560 10, 660 70 S 880 110, 990 40"
          stroke="url(#pathGrad)" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={length} strokeDashoffset={length}
        />
        <defs>
          <linearGradient id="pathGrad" x1="0" y1="0" x2="1000" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ff5da2" />
            <stop offset="0.5" stopColor="#2f6bff" />
            <stop offset="1" stopColor="#00b39a" />
          </linearGradient>
        </defs>
        <circle cx="10" cy="90" r="8" fill="#ff5da2" stroke="#1b1430" strokeWidth="2" />
        <circle cx="500" cy="42" r="8" fill="#2f6bff" stroke="#1b1430" strokeWidth="2" />
        <circle cx="990" cy="40" r="8" fill="#00b39a" stroke="#1b1430" strokeWidth="2" />
      </svg>
    </div>
  );
}
