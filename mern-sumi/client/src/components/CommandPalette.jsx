import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionsApi } from '../api.js';

// D14 command palette: Ctrl/Cmd+K anywhere, searches live sessions and jumps
// to pages. Arrow keys move, Enter opens, Escape closes and focus returns to
// whatever opened it.
export default function CommandPalette({ open, onClose, user }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const returnTo = useRef(null);
  const [query, setQuery] = useState('');
  const [sessions, setSessions] = useState([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    returnTo.current = document.activeElement;
    setQuery(''); setActive(0);
    sessionsApi.list().then((d) => setSessions(d.sessions)).catch(() => setSessions([]));
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 30);
    return () => {
      clearTimeout(t);
      if (returnTo.current && returnTo.current.focus) returnTo.current.focus();
    };
  }, [open]);

  const items = useMemo(() => {
    const pages = [
      { id: 'page-home', label: 'Home — studio bento', hint: 'Page', to: '/' },
      { id: 'page-sessions', label: 'Sessions — browse the calendar', hint: 'Page', to: '/sessions' },
      ...(user ? [
        { id: 'page-bookings', label: 'My seats — booking pipeline', hint: 'Page', to: '/bookings' },
        { id: 'page-dashboard', label: 'Dashboard — command centre', hint: 'Page', to: '/dashboard' }
      ] : [
        { id: 'page-login', label: 'Sign in', hint: 'Page', to: '/login' },
        { id: 'page-register', label: 'Join the studio', hint: 'Page', to: '/register' }
      ])
    ];
    const sessionItems = sessions.map((s) => ({
      id: `session-${s._id}`, label: `${s.title} — ${s.script}, ${s.city}`, hint: `Stroke fit ${s.score}`, to: `/sessions/${s._id}`
    }));
    const all = [...pages, ...sessionItems];
    const q = query.trim().toLowerCase();
    return q ? all.filter((i) => i.label.toLowerCase().includes(q)) : all;
  }, [query, sessions, user]);

  useEffect(() => { setActive(0); }, [query]);

  if (!open) return null;

  function choose(item) {
    if (!item) return;
    onClose();
    navigate(item.to);
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(items[active]); }
  }
  return (
    <div className="palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <label className="palette-label" htmlFor="palette-input">Command palette</label>
        <input id="palette-input" ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey} placeholder="Search sessions or jump to a page…" autoComplete="off"
          role="combobox" aria-expanded="true" aria-controls="palette-list"
          aria-activedescendant={items[active] ? items[active].id : undefined} />
        <ul id="palette-list" className="palette-list" role="listbox" aria-label="Commands">
          {items.map((item, i) => (
            <li key={item.id} id={item.id} role="option" aria-selected={i === active}
              className={`palette-item ${i === active ? 'active' : ''}`}
              onMouseEnter={() => setActive(i)} onClick={() => choose(item)}>
              <span>{item.label}</span><span className="palette-hint">{item.hint}</span>
            </li>
          ))}
          {items.length === 0 && <li className="palette-empty">No matches — try a script name like Kaisho.</li>}
        </ul>
        <p className="palette-foot">Arrow keys move · Enter open · Esc close</p>
      </div>
    </div>
  );
}
