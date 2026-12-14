import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// D15 radial menu: a floating seal button fans actions out in an arc.
// Fully keyboard reachable (real buttons), Escape closes and focus returns
// to the seal.
export default function RadialMenu({ user, onOpenPalette }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const sealRef = useRef(null);
  const firstRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    if (firstRef.current) firstRef.current.focus();
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); if (sealRef.current) sealRef.current.focus(); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const actions = [
    { label: 'Sessions', run: () => navigate('/sessions') },
    { label: user ? 'My seats' : 'Sign in', run: () => navigate(user ? '/bookings' : '/login') },
    { label: user ? 'Dashboard' : 'Join', run: () => navigate(user ? '/dashboard' : '/register') },
    { label: 'Palette', run: () => onOpenPalette() }
  ];
  function act(action) { setOpen(false); action.run(); }
  return (
    <div className={`radial ${open ? 'open' : ''}`}>
      {open && actions.map((action, i) => (
        <button key={action.label} type="button" ref={i === 0 ? firstRef : undefined}
          className={`radial-item radial-item-${i}`} onClick={() => act(action)}>
          {action.label}
        </button>
      ))}
      <button type="button" ref={sealRef} className="radial-seal" aria-expanded={open}
        aria-haspopup="menu" aria-label={open ? 'Close quick menu' : 'Open quick menu'}
        onClick={() => setOpen((o) => !o)}>
        <span aria-hidden="true">墨</span>
      </button>
    </div>
  );
}
