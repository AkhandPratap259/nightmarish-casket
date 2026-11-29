import { useRef, useState } from 'react';

// Press and hold for ~900ms to confirm. Releasing early cancels.
// Prevents accidental confirmation of a donation appointment.
export default function HoldToConfirm({ label = 'Hold to confirm', holdingLabel = 'Keep holding…', confirmedLabel = 'Confirmed', onConfirm, disabled }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const HOLD_MS = 900;

  function tick(now) {
    const elapsed = now - startRef.current;
    const pct = Math.min(100, (elapsed / HOLD_MS) * 100);
    setProgress(pct);
    if (pct >= 100) {
      setDone(true);
      onConfirm?.();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }

  function start(e) {
    if (disabled || done) return;
    e.preventDefault();
    startRef.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  }

  function cancel() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (!done) setProgress(0);
  }

  return (
    <button
      type="button"
      className="hold-btn"
      disabled={disabled || done}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); }}
      onKeyUp={cancel}
      aria-label={done ? confirmedLabel : `${label} — press and hold to confirm`}
    >
      <span className="hold-fill" style={{ width: `${progress}%` }} aria-hidden="true" />
      <span>{done ? `✓ ${confirmedLabel}` : progress > 0 ? holdingLabel : label}</span>
    </button>
  );
}
