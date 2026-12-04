import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { gigsApi, authApi } from '../api';
import { useAuth } from '../context/AuthContext';

// D14 Command palette: Ctrl/⌘K opens it; arrow keys + Enter navigate.
// Actions jump to gigs, venues and musicians, open pages, or post a gig.
export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [gigs, setGigs] = useState([]);
  const [musicians, setMusicians] = useState([]);
  const [venues, setVenues] = useState([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const previousFocus = useRef(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement;
    setQuery('');
    setActive(0);
    inputRef.current?.focus();
    gigsApi.list({ status: 'open' }).then(setGigs).catch(() => setGigs([]));
    authApi.musicians().then(setMusicians).catch(() => setMusicians([]));
    if (user?.role === 'venue' || user?.role === 'admin') {
      gigsApi.myVenues().then(setVenues).catch(() => setVenues([]));
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (previousFocus.current?.focus) previousFocus.current.focus();
    };
  }, [open, onClose]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = [];
    out.push({ kind: 'Page', label: 'Browse gigs — swipe the deck', run: () => navigate('/browse') });
    out.push({ kind: 'Page', label: 'Tonight board', run: () => navigate('/tonight') });
    if (user?.role === 'musician') out.push({ kind: 'Page', label: 'My gigs & setlists', run: () => navigate('/my-gigs') });
    if (user?.role === 'venue' || user?.role === 'admin') {
      out.push({ kind: 'Page', label: 'Venue desk — gigs & applications', run: () => navigate('/venue-desk') });
      out.push({ kind: 'Action', label: 'Post a new gig slot', run: () => navigate('/venue-desk?new=1') });
    }
    if (user) {
      out.push({ kind: 'Page', label: 'Followed acts & venues', run: () => navigate('/followed') });
      out.push({ kind: 'Action', label: 'Sign out', run: () => { logout(); navigate('/'); } });
    } else {
      out.push({ kind: 'Page', label: 'Sign in', run: () => navigate('/login') });
      out.push({ kind: 'Page', label: 'Join GigDeck', run: () => navigate('/register') });
    }
    if (q) {
      for (const g of gigs) {
        if (`${g.title} ${g.genre} ${g.city} ${g.venue?.name || ''}`.toLowerCase().includes(q)) {
          out.push({ kind: 'Gig', label: `${g.title} — ${g.venue?.name || ''}, ${g.city}`, run: () => navigate(`/gigs/${g.id || g._id}`) });
        }
      }
      for (const m of musicians) {
        if (`${m.actName} ${m.name} ${m.genres?.join(' ')}`.toLowerCase().includes(q)) {
          out.push({ kind: 'Act', label: `${m.actName || m.name} — ${(m.genres || []).join(', ')}`, run: () => navigate('/followed') });
        }
      }
      for (const v of venues) {
        if (`${v.name} ${v.city}`.toLowerCase().includes(q)) {
          out.push({ kind: 'Venue', label: `${v.name} — ${v.city}`, run: () => navigate('/venue-desk') });
        }
      }
    }
    return out.slice(0, 12);
  }, [query, gigs, musicians, venues, user, navigate, logout]);

  useEffect(() => { setActive(0); }, [query]);

  if (!open) return null;

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      const item = items[active];
      onClose();
      item.run();
    }
  }

  return createPortal(
    <div className="palette-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a gig, act, venue or action…"
          aria-label="Search gigs, acts, venues and actions"
        />
        <ul className="palette-list" role="listbox" aria-label="Results">
          {items.length === 0 && <li><button type="button" disabled>No matches — try another word</button></li>}
          {items.map((item, i) => (
            <li key={`${item.kind}-${item.label}`}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                className={i === active ? 'active' : ''}
                onMouseEnter={() => setActive(i)}
                onClick={() => { onClose(); item.run(); }}
              >
                <span className="pal-kind">{item.kind}</span>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="palette-hint">
          <kbd>↑</kbd> <kbd>↓</kbd> to move · <kbd>Enter</kbd> to go · <kbd>Esc</kbd> to close
        </div>
      </div>
    </div>,
    document.body
  );
}
