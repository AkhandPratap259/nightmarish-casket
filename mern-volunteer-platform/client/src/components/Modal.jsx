import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Dialog rendered through a portal on document.body, so it is never
// hidden behind the sticky nav. Focus trap, Escape/backdrop close and
// focus return are all handled here.
export default function Modal({ title, onClose, children, labelledBy }) {
  const ref = useRef(null);
  const previousFocus = useRef(document.activeElement);

  useEffect(() => {
    const el = ref.current;
    const focusable = el?.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    focusable?.[0]?.focus();
    function onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && focusable?.length) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (previousFocus.current?.focus) previousFocus.current.focus();
    };
  }, [onClose]);

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy || 'modal-title'} ref={ref}>
        <button className="btn ghost small modal-close" type="button" onClick={onClose} aria-label="Close dialog">
          ✕ Close
        </button>
        {title && <h2 id="modal-title">{title}</h2>}
        {children}
      </div>
    </div>,
    document.body
  );
}
