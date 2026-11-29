import { useEffect, useRef, useState } from 'react';
// Scroll-scrubbed SVG path drawing: the orbit path draws itself with scroll progress.
export default function OrbitScrub() {
  const ref = useRef(null); const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setProgress(1); return; }
    const onScroll = () => {
      const el = ref.current; if (!el) return;
      const rect = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
      setProgress(p);
    };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const len = 1200; const offset = len * (1 - progress);
  return (
    <svg ref={ref} className="scrub-path" viewBox="0 0 600 220" aria-hidden="true">
      <path d="M20 180 C 150 20, 300 220, 420 60 S 560 120, 580 40" fill="none" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray={len} strokeDashoffset={offset} />
      <path d="M20 200 C 180 80, 320 200, 580 90" fill="none" stroke="#ff2e88" strokeWidth="2" strokeDasharray={len} strokeDashoffset={offset} opacity=".7" />
      <circle cx={20 + progress * 560} cy={180 - progress * 140} r="6" fill="#facc15" />
    </svg>
  );
}
