import { useEffect, useRef, useState } from 'react';
// D6 text scramble: spec readouts scramble into place on mount / value change.
// Runs ~200ms, transform-free text swap only; renders final text immediately
// under prefers-reduced-motion.
const CHARS = '!<>-_\\/[]{}=+*^?#0123456789';
function scrambled(text) {
  return [...text].map(c => (c === ' ' ? ' ' : CHARS[Math.floor(Math.random() * CHARS.length)])).join('');
}
export default function Scramble({ text, className = '' }) {
  const [out, setOut] = useState(() => scrambled(text));
  const reduced = useRef(false);
  useEffect(() => { reduced.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }, []);
  useEffect(() => {
    if (reduced.current) { setOut(text); return undefined; }
    const total = 12; // ~200ms at 60fps
    let frame = 0;
    let raf;
    const tick = () => {
      frame += 1;
      const reveal = Math.floor((frame / total) * text.length);
      let s = text.slice(0, reveal);
      for (let i = reveal; i < text.length; i += 1) s += text[i] === ' ' ? ' ' : CHARS[Math.floor(Math.random() * CHARS.length)];
      setOut(s);
      if (frame < total) raf = requestAnimationFrame(tick);
      else setOut(text);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text]);
  return <span className={`scramble ${className}`}>{out}</span>;
}
