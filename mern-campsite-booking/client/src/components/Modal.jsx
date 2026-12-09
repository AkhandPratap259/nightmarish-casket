import { useEffect, useRef } from 'react';

// Accessible dialog: Escape and backdrop click close it, focus returns to
// the element that opened it, and focus moves inside on open.
export default function Modal({ title, onClose, children }) {
  const dialogRef = useRef(null);
  const openerRef = useRef(document.activeElement);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const el = dialogRef.current;
    const focusable = el && el.querySelector('button, input, select, [tabindex]:not([tabindex="-1"])');
    if (focusable) focusable.focus();
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    }
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey, true);
      const opener = openerRef.current;
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={dialogRef}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
