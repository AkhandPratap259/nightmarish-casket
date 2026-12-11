import React, { useEffect, useRef } from 'react';
// D18 mouse-follow image trail: little paper stamps are pasted along the
// pointer path inside the hero, each fading in mechanical steps. Disabled
// for touch and reduced-motion users.
const GLYPHS = ['✉', '印', '✿', '☰', '✦', '⌂'];
const HUES = ['#c73e2c', '#2e5e4e', '#d9a441', '#33526b', '#8a4b6b'];
export default function StampTrail({ hostRef }) {
  const layerRef = useRef(null);
  useEffect(() => {
    const host = hostRef.current;
    const layer = layerRef.current;
    if (!host || !layer) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (window.matchMedia('(pointer: coarse)').matches) return undefined;
    let last = 0; let i = 0;
    function onMove(e) {
      const now = performance.now();
      if (now - last < 90) return;
      last = now;
      const rect = host.getBoundingClientRect();
      const el = document.createElement('span');
      el.className = 'trail-stamp';
      el.textContent = GLYPHS[i % GLYPHS.length];
      el.style.left = `${e.clientX - rect.left}px`;
      el.style.top = `${e.clientY - rect.top}px`;
      el.style.color = HUES[i % HUES.length];
      el.style.setProperty('--tilt', `${((i * 37) % 25) - 12}deg`);
      i += 1;
      layer.appendChild(el);
      window.setTimeout(() => el.remove(), 1100);
      while (layer.children.length > 18) layer.firstChild.remove();
    }
    host.addEventListener('pointermove', onMove);
    return () => host.removeEventListener('pointermove', onMove);
  }, [hostRef]);
  return <div className="stamp-trail" ref={layerRef} aria-hidden="true" />;
}
