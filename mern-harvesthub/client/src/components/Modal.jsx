import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
// Accessible dialog: Escape and backdrop click close it, focus returns to
// the element that opened it.
export default function Modal({ open, onClose, title, children, labelledBy }) {
  const dialogRef = useRef(null);
  const openerRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    openerRef.current = document.activeElement;
    const dialog = dialogRef.current;
    const first = dialog?.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (first) first.focus();
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (openerRef.current && openerRef.current.focus) openerRef.current.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy || 'modal-title'} ref={dialogRef}>
        {title ? <h2 id="modal-title">{title}</h2> : null}
        {children}
      </div>
    </div>,
    document.body
  );
}
