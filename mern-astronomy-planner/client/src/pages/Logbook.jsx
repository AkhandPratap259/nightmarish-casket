import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../api.js';

export default function Logbook() {
  const [logs, setLogs] = useState([]); const [objects, setObjects] = useState([]);
  const [error, setError] = useState(''); const [feed, setFeed] = useState([]);
  const [form, setForm] = useState({ object: '', date: new Date().toISOString().slice(0, 10), seeing: 3, transparency: 3, rating: 4, notes: '', equipmentUsed: '' });
  const load = async () => { try { setLogs(await api.logs()); const d = await api.objects({ limit: 50 }); setObjects(d.items); if (d.items[0]) setForm((f) => ({ ...f, object: f.object || d.items[0]._id })); } catch (e) { setError(e.message); } };
  useEffect(() => {
    load();
    const socket = io('http://localhost:5000');
    socket.on('log:created', (log) => setFeed((f) => [log, ...f].slice(0, 5)));
    return () => socket.disconnect();
  }, []);
  const create = async (e) => { e.preventDefault(); setError(''); try { await api.createLog({ ...form, date: new Date(form.date).toISOString() }); load(); } catch (err) { setError(err.message); } };
  return (
    <main className="page wrap" id="main">
      <h1>Observation Logbook</h1>
      {feed.length > 0 && <div className="card" role="status" aria-live="polite" style={{ borderColor: 'rgba(34,211,238,.5)' }}><p className="eyebrow">Live feed</p><ul>{feed.map((l, i) => <li key={i}>New log: {l.object?.name || 'an object'} — rating {l.rating}/5</li>)}</ul></div>}
      <form className="card" onSubmit={create} style={{ marginTop: '1.5rem' }}>
        <div className="field"><label htmlFor="lobj">Object</label><select id="lobj" value={form.object} onChange={(e) => setForm({ ...form, object: e.target.value })} required>{objects.map((o) => <option key={o._id} value={o._id}>{o.name} ({o.catalogueId})</option>)}</select></div>
        <div className="grid grid-2">
          <div className="field"><label htmlFor="ldate">Date</label><input id="ldate" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div>
          <div className="field"><label htmlFor="leq">Equipment used</label><input id="leq" value={form.equipmentUsed} onChange={(e) => setForm({ ...form, equipmentUsed: e.target.value })} placeholder="e.g. 8-inch Dobsonian" /></div>
          <div className="field"><label htmlFor="seeing">Seeing (1–5)</label><input id="seeing" type="number" min="1" max="5" value={form.seeing} onChange={(e) => setForm({ ...form, seeing: parseInt(e.target.value, 10) })} /></div>
          <div className="field"><label htmlFor="trans">Transparency (1–5)</label><input id="trans" type="number" min="1" max="5" value={form.transparency} onChange={(e) => setForm({ ...form, transparency: parseInt(e.target.value, 10) })} /></div>
          <div className="field"><label htmlFor="rating">Rating (1–5)</label><input id="rating" type="number" min="1" max="5" value={form.rating} onChange={(e) => setForm({ ...form, rating: parseInt(e.target.value, 10) })} /></div>
        </div>
        <div className="field"><label htmlFor="lnotes">Notes</label><textarea id="lnotes" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit">Add log entry</button>
      </form>
      <div className="grid" style={{ marginTop: '1.5rem' }}>
        {logs.map((l) => (
          <article className="card" key={l._id}>
            <h2 style={{ fontSize: '1.2rem' }}>{l.object?.name || 'Object'} — {new Date(l.date).toLocaleDateString()}</h2>
            <p className="lede">Seeing {l.seeing}/5 · Transparency {l.transparency}/5 · Rating {l.rating}/5{ l.equipmentUsed ? ` · ${l.equipmentUsed}` : ''}</p>
            {l.notes && <p>{l.notes}</p>}
            <button className="btn btn-ghost" onClick={async () => { await api.deleteLog(l._id); load(); }}>Delete</button>
          </article>
        ))}
        {logs.length === 0 && <p role="status">No observations logged yet.</p>}
      </div>
    </main>
  );
}
