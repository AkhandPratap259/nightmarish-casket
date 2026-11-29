import { useEffect, useRef, useState } from 'react';
const CHARS = '✦·*#°+';
// Text-scramble + split-text reveal. Respects reduced motion and works with JS animations disabled (final text is in the DOM).
export default function ScrambleHeading({ text, level = 1, className = '' }) {
  const [shown, setShown] = useState(text);
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(text); return; }
    let frame = 0; const total = 28;
    const id = setInterval(() => {
      frame++;
      const reveal = Math.floor((frame / total) * text.length);
      let out = text.slice(0, reveal);
      for (let i = reveal; i < text.length; i++) out += text[i] === ' ' ? ' ' : CHARS[(i + frame) % CHARS.length];
      setShown(out);
      if (frame >= total) { setShown(text); clearInterval(id); }
    }, 30);
    return () => clearInterval(id);
  }, [text]);
  const Tag = `h${level}`;
  return <Tag ref={ref} className={className} aria-label={text}>{shown.split(' ').map((w, i) => <span key={i} style={{ display: 'inline-block', marginRight: '.28em' }}>{w}</span>)}</Tag>;
}
