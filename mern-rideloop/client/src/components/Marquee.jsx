import { useEffect, useRef } from 'react';

// Scroll-velocity marquee (D12): the strip scrolls at a base speed and
// accelerates with how fast the page is being scrolled — the faster you
// scroll, the faster the rides fly past.
export default function Marquee({ items, ariaLabel }) {
  const trackRef = useRef(null);
  const velRef = useRef(0);
  const lastYRef = useRef(0);
  const posRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    lastYRef.current = window.scrollY;
    function onScroll() {
      const dy = window.scrollY - lastYRef.current;
      lastYRef.current = window.scrollY;
      velRef.current = Math.max(-8, Math.min(8, velRef.current + dy * 0.02));
    }
    function tick() {
      velRef.current *= 0.94;
      posRef.current += 0.9 + Math.abs(velRef.current) * 2.2;
      const el = trackRef.current;
      if (el) {
        const half = el.scrollWidth / 2;
        el.style.transform = `translateX(-${posRef.current % half}px)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (!items.length) return null;
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-label={ariaLabel || 'Live rides'}>
      <div className="marquee-track" ref={trackRef}>
        {row.map((item, i) => (
          <span key={i} className="marquee-item" aria-hidden={i >= items.length}>
            <span className="marquee-dot" aria-hidden="true">●</span> {item}
          </span>
        ))}
      </div>
    </div>
  );
}
