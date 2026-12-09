import { useEffect, useRef, useState } from 'react';

// Press-and-hold to confirm (D16 family): the fill creeps up while held and
// fires only on a full hold. Keyboard users get the same action on Enter/Space
// via the button's click, and a short hold is not required for them.
export default function HoldButton({ children, onConfirm, holdMs = 1100, disabled = false, className = '' }) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const doneRef = useRef(false);

  function stop() {
    cancelAnimationFrame(rafRef.current);
    setHolding(false);
    if (!doneRef.current) setProgress(0);
  }
  function tick() {
    const elapsed = Date.now() - startRef.current;
    const p = Math.min(1, elapsed / holdMs);
    setProgress(p);
    if (p >= 1) {
      doneRef.current = true;
      setHolding(false);
      onConfirm();
      setTimeout(() => { doneRef.current = false; setProgress(0); }, 400);
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }
  function start(e) {
    if (disabled || doneRef.current) return;
    if (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    doneRef.current = false;
    startRef.current = Date.now();
    setHolding(true);
    rafRef.current = requestAnimationFrame(tick);
  }
  useEffect(() => stop, []);
  return (
    <button
      type="button"
      className={`hold-btn ${holding ? 'holding' : ''} ${className}`}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={start}
      onKeyUp={stop}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`${children} — press and hold to confirm`}
    >
      <span className="hold-fill" style={{ width: `${progress * 100}%` }} aria-hidden="true" />
      <span className="hold-label">{holding ? `Hold… ${Math.round(progress * 100)}%` : children}</span>
    </button>
  );
}
