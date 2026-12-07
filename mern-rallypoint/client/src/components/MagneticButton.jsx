import { useRef } from 'react';
// D1 — magnetic button: the button leans toward the pointer and springs back.
export default function MagneticButton({ children, className = '', ...props }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.28}px)`;
  };
  const onLeave = () => { if (ref.current) ref.current.style.transform = ''; };
  return (
    <button ref={ref} className={`btn magnetic ${className}`} onPointerMove={onMove} onPointerLeave={onLeave} {...props}>
      {children}
    </button>
  );
}
