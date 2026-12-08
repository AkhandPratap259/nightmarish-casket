import { useEffect, useRef, useState } from 'react';

// D16 Hold-to-confirm: press and hold (pointer or keyboard) for HOLD_MS.
// The fill shows progress; releasing early cancels. A plain click never
// fires the action, so an order cannot be placed by accident.
const HOLD_MS = 900;
export default function HoldButton({ onConfirm, children, className = '', disabled = false, ariaLabel }) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const doneRef = useRef(false);
  const stop = () => {
    cancelAnimationFrame(rafRef.current);
    setHolding(false);
    if (!doneRef.current) setProgress(0);
  };
  const start = () => {
    if (disabled || doneRef.current) return;
    doneRef.current = false;
    startRef.current = performance.now();
    setHolding(true);
    const tick = (now) => {
      const p = Math.min(1, (now - startRef.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        doneRef.current = true;
        setHolding(false);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);
  return (
    <button
      type="button"
      className={`hold-btn ${className} ${holding ? 'holding' : ''}`}
      disabled={disabled}
      aria-label={ariaLabel || (typeof children === 'string' ? children : 'Hold to confirm')}
      onPointerDown={(e) => { e.preventDefault(); start(); }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
      onBlur={stop}
    >
      <span className="hold-fill" style={{ width: `${progress * 100}%` }} aria-hidden="true" />
      <span className="hold-label">{holding ? 'Keep holding…' : children}</span>
    </button>
  );
}
