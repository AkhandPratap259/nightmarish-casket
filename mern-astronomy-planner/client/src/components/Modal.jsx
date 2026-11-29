import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
// Dialog through a portal on document.body: focus trap, Escape/backdrop close, focus return.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null); const prev = useRef(document.activeElement);
  useEffect(() => {
    const el = ref.current; const focusables = el.querySelectorAll('button,input,select,textarea,a[href]');
    if (focusables[0]) focusables[0].focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const items = [...el.querySelectorAll('button,input,select,textarea,a[href]')].filter((n) => !n.disabled);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (prev.current && prev.current.focus) prev.current.focus(); };
  }, [onClose]);
  return createPortal(
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><h2>{title}</h2><button className="btn btn-ghost" onClick={onClose} aria-label="Close dialog">✕</button></div>
        {children}
      </div>
    </div>, document.body);
}
