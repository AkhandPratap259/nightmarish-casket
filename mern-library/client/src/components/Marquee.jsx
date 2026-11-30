import { useEffect, useRef } from 'react';

// Scroll-velocity marquee (D12): the ticker of real catalogue titles
// speeds up as the reader scrolls faster, and eases back when they stop.
export default function Marquee({ items, className = '' }) {
  const trackRef = useRef(null);
  const speedRef = useRef(1);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    let lastY = window.scrollY;
    let raf = 0;
    function onScroll() {
      const v = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      speedRef.current = Math.min(6, 1 + v / 18);
    }
    function tick() {
      speedRef.current += (1 - speedRef.current) * 0.04;
      if (trackRef.current) {
        trackRef.current.style.setProperty('--marquee-speed', speedRef.current.toFixed(2));
      }
      raf = requestAnimationFrame(tick);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const row = [...items, ...items];
  return (
    <div className={`marquee ${className}`} aria-hidden="true">
      <div ref={trackRef} className="marquee-track">
        {row.map((t, i) => (
          <span key={i} className="marquee-item">
            <span className="marquee-seal">印</span> {t}
          </span>
        ))}
      </div>
    </div>
  );
}
