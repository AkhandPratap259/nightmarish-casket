import { useEffect, useRef } from 'react';

// Gooey ink blobs (D10): SVG goo filter over drifting blobs that ease
// toward the pointer. On touch or reduced motion they drift on their own.
export default function GooeyHero({ className = '' }) {
  const wrapRef = useRef(null);
  const blobsRef = useRef([]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    const blobs = blobsRef.current;
    let raf = 0;
    let tx = 0.5, ty = 0.45, cx = 0.5, cy = 0.45;
    let t = 0;

    function onMove(e) {
      const r = wrap.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
    }
    function tick() {
      t += 0.008;
      cx += (tx - cx) * 0.045;
      cy += (ty - cy) * 0.045;
      blobs.forEach((b, i) => {
        if (!b) return;
        const drift = reduced ? 0 : Math.sin(t + i * 1.7) * 14;
        const px = (cx * 100 + Math.cos(t * 0.7 + i * 2.1) * 6) + '%';
        const py = (cy * 100 + drift * 0.4) + '%';
        b.style.left = `calc(${px} - ${b.dataset.size / 2}px)`;
        b.style.top = `calc(${py} - ${b.dataset.size / 2}px)`;
      });
      raf = requestAnimationFrame(tick);
    }
    if (!reduced) {
      wrap.addEventListener('pointermove', onMove);
      raf = requestAnimationFrame(tick);
    }
    return () => {
      wrap.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const blobs = [
    { size: 220, color: '#C73E2C', cls: 'goo-1' },
    { size: 170, color: '#2E4A6B', cls: 'goo-2' },
    { size: 130, color: '#B98A2F', cls: 'goo-3' },
    { size: 90, color: '#3E5C43', cls: 'goo-4' }
  ];

  return (
    <div ref={wrapRef} className={`goo-field ${className}`} aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="goo-filter">
            <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div className="goo-layer">
        {blobs.map((b, i) => (
          <span
            key={b.cls}
            ref={(el) => { blobsRef.current[i] = el; }}
            data-size={b.size}
            className={`goo-blob ${b.cls}`}
            style={{ width: b.size, height: b.size, background: b.color }}
          />
        ))}
      </div>
    </div>
  );
}
