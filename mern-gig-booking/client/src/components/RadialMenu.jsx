import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

// D15 Radial menu: long-press / right-click / button on a gig card opens
// a ring of actions around the pointer: Apply, Save, Details, Follow venue.
const ACTIONS = [
  { key: 'apply', label: 'Apply', icon: '♪', color: 'var(--yellow)' },
  { key: 'save', label: 'Save', icon: '★', color: 'var(--mint)' },
  { key: 'details', label: 'Details', icon: '≡', color: 'var(--sky)' },
  { key: 'follow', label: 'Follow venue', icon: '♥', color: 'var(--peach)' }
];

export default function RadialMenu({ x, y, onAction, onClose }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    function onDown(e) {
      if (!e.target.closest('.radial-wrap')) onClose();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [onClose]);

  const radius = 86;
  return createPortal(
    <div className="radial-wrap" style={{ left: x, top: y }} role="menu" aria-label="Gig quick actions">
      <button type="button" className="radial-center" onClick={onClose} aria-label="Close quick actions">✕</button>
      {ACTIONS.map((a, i) => {
        const angle = (-90 + i * 90) * (Math.PI / 180);
        const dx = Math.cos(angle) * radius;
        const dy = Math.sin(angle) * radius;
        return (
          <button
            key={a.key}
            type="button"
            role="menuitem"
            className="radial-item"
            style={{ left: dx, top: dy, background: a.color }}
            onClick={() => { onAction(a.key); onClose(); }}
          >
            <span aria-hidden="true" style={{ fontSize: '1.2rem' }}>{a.icon}</span>
            {a.label}
          </button>
        );
      })}
    </div>,
    document.body
  );
}
