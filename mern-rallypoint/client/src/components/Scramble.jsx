import { useEffect, useRef } from 'react';
// Text scramble: the readout flickers through glyphs, then settles —
// used for the live balance score and the hero stat line.
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/\\';
export default function Scramble({ text, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const target = String(text);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = target; return undefined; }
    let frame = 0;
    const total = 14 + target.length * 2;
    const id = setInterval(() => {
      frame += 1;
      const settled = Math.floor((frame / total) * target.length);
      let out = target.slice(0, settled);
      for (let i = settled; i < target.length; i += 1) out += target[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      el.textContent = out;
      if (frame >= total) { el.textContent = target; clearInterval(id); }
    }, 28);
    return () => clearInterval(id);
  }, [text]);
  return <span ref={ref} className={className}>{text}</span>;
}
