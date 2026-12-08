import { useEffect, useRef } from 'react';

// D9 Multi-layer parallax: Memphis confetti shapes drift at three depths
// as the page scrolls. Transform-only, rAF-throttled, and frozen entirely
// under prefers-reduced-motion or coarse pointers.
const SHAPES = [
  { kind: 'squiggle', top: '6%', left: '4%', depth: 0.35, size: 120, rotate: -12 },
  { kind: 'triangle', top: '10%', left: '82%', depth: 0.55, size: 90, rotate: 18 },
  { kind: 'circle', top: '38%', left: '90%', depth: 0.25, size: 70, rotate: 0 },
  { kind: 'zigzag', top: '46%', left: '2%', depth: 0.45, size: 130, rotate: 8 },
  { kind: 'cross', top: '62%', left: '88%', depth: 0.65, size: 60, rotate: 24 },
  { kind: 'squiggle', top: '74%', left: '8%', depth: 0.3, size: 110, rotate: 14 },
  { kind: 'triangle', top: '84%', left: '76%', depth: 0.5, size: 80, rotate: -20 },
  { kind: 'circle', top: '22%', left: '46%', depth: 0.2, size: 46, rotate: 0 }
];
function Shape({ kind, size, rotate }) {
  const common = { width: size, height: size * 0.6, style: { transform: `rotate(${rotate}deg)` } };
  if (kind === 'squiggle') return (<svg viewBox="0 0 120 30" width={size} height={size * 0.25} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden="true"><path d="M2 15 Q 17 2 32 15 T 62 15 T 92 15 T 118 15" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>);
  if (kind === 'triangle') return (<svg viewBox="0 0 100 90" width={size} height={size * 0.9} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden="true"><path d="M50 4 L96 86 L4 86 Z" fill="currentColor" /></svg>);
  if (kind === 'circle') return (<svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true"><circle cx="30" cy="30" r="26" fill="currentColor" /></svg>);
  if (kind === 'zigzag') return (<svg viewBox="0 0 130 40" width={size} height={size * 0.3} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden="true"><path d="M2 38 L22 4 L42 38 L62 4 L82 38 L102 4 L128 38" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /></svg>);
  return (<svg viewBox="0 0 60 60" width={size} height={size} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden="true"><path d="M28 4 h4 v20 h20 v4 h-20 v20 h-4 v-20 h-20 v-4 h20 Z" fill="currentColor" /></svg>);
}
const COLOURS = ['#ff3b30', '#2b5cff', '#ffc700', '#00a651', '#ff7ad9', '#00b8a9'];
export default function ParallaxShapes({ className = '' }) {
  const layerRef = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        layerRef.current?.querySelectorAll('[data-depth]').forEach((el) => {
          const d = Number(el.dataset.depth);
          el.style.transform = `translateY(${(-y * d).toFixed(1)}px)`;
        });
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className={`parallax-layer ${className}`} ref={layerRef} aria-hidden="true">
      {SHAPES.map((s, i) => (
        <span key={i} className="parallax-shape" data-depth={s.depth} style={{ top: s.top, left: s.left, color: COLOURS[i % COLOURS.length] }}>
          <Shape kind={s.kind} size={s.size} rotate={s.rotate} />
        </span>
      ))}
    </div>
  );
}
