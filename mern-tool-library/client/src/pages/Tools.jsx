import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toolsApi, CATEGORIES } from '../api.js';
import ToolCard from '../components/ToolCard.jsx';
import ShedPlan from '../components/ShedPlan.jsx';
export default function Tools({ user }) {
  const [tools, setTools] = useState([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [view, setView] = useState('grid');
  const [tray, setTray] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { toolsApi.list().then(setTools).catch(e => setError(e.message)); }, []);
  const shown = useMemo(() => tools.filter(t => (!cat || t.category === cat) && (!q || (t.name + t.description + t.category).toLowerCase().includes(q.toLowerCase()))), [tools, q, cat]);
  function addToTray(tool) { if (tool.status !== 'available') return; setTray(t => t.some(x => x._id === tool._id) ? t : [...t, tool]); }
  return (
    <main className="page" id="main" tabIndex={-1}>
      <h1>The shelves</h1>
      <p className="lede">Every tool the neighbours have lent. Tap Add to tray to shortlist one, then open a tool to pick your dates.</p>
      <div className="filter-bar">
        <label>Search<input value={q} onChange={e => setQ(e.target.value)} placeholder="drill, mower, sewing…" /></label>
        <label>Category<select value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
        <div className="view-toggle" role="group" aria-label="View">
          <button type="button" className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')}>Card grid</button>
          <button type="button" className={view === 'plan' ? 'on' : ''} onClick={() => setView('plan')}>Shed plan</button>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {view === 'plan' ? <ShedPlan tools={shown} /> : (
        <div className="tool-grid">{shown.map(t => <ToolCard key={t._id} tool={t} onAddToTray={addToTray} />)}
          {shown.length === 0 && <div className="empty"><h2>Nothing on this shelf</h2><p>Try a different search or category — or list a tool of your own.</p></div>}
        </div>
      )}
      <aside className="tray" aria-label="Borrow tray">
        <h2>Borrow tray ({tray.length})</h2>
        {tray.length === 0 ? <p>Tap Add to tray on a tool card. Nothing is booked until you request dates on the tool’s page.</p> : (
          <ul>{tray.map(t => <li key={t._id}><Link to={`/tools/${t._id}`}>{t.name}</Link> <button type="button" onClick={() => setTray(x => x.filter(y => y._id !== t._id))} aria-label={`Remove ${t.name}`}>×</button></li>)}</ul>
        )}
      </aside>
      {!user && <p className="note">Sign in to request a borrow — the demo accounts on the sign-in page work straight away.</p>}
    </main>
  );
}
