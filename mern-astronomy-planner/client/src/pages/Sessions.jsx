import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';

export default function Sessions() {
  const [sessions, setSessions] = useState([]); const [objects, setObjects] = useState([]);
  const [error, setError] = useState(''); const [ok, setOk] = useState('');
  const [form, setForm] = useState({ date: '', locationName: 'Rooftop', latitude: 28.6, longitude: 77.2 });
  const [targetModal, setTargetModal] = useState(null); const [targetId, setTargetId] = useState('');
  const load = async () => { try { setSessions(await api.sessions()); const d = await api.objects({ limit: 50 }); setObjects(d.items); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); }, []);
  const create = async (e) => { e.preventDefault(); setError(''); setOk(''); try { await api.createSession({ ...form, date: new Date(form.date).toISOString() }); setOk('Session planned.'); load(); } catch (err) { setError(err.message); } };
  const addTarget = async () => { try { await api.addTarget(targetModal._id, { object: targetId }); setTargetModal(null); setOk('Target added.'); load(); } catch (err) { setError(err.message); } };
  return (
    <main className="page wrap" id="main">
      <h1>Observation Sessions</h1>
      <p className="lede">Sessions within 2 hours of another planned session are refused, and the same object cannot be added twice to one session.</p>
      <form className="card" onSubmit={create} style={{ marginTop: '1.5rem' }}>
        <div className="field"><label htmlFor="sdate">Date &amp; time</label><input id="sdate" type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div>
        <div className="field"><label htmlFor="loc">Location</label><input id="loc" value={form.locationName} onChange={(e) => setForm({ ...form, locationName: e.target.value })} required /></div>
        <div className="grid grid-2">
          <div className="field"><label htmlFor="slat">Latitude</label><input id="slat" type="number" step="0.1" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: parseFloat(e.target.value) })} /></div>
          <div className="field"><label htmlFor="slon">Longitude</label><input id="slon" type="number" step="0.1" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: parseFloat(e.target.value) })} /></div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {ok && <p role="status" aria-live="polite">{ok}</p>}
        <button className="btn btn-primary" type="submit">Plan session</button>
      </form>
      <div className="grid" style={{ marginTop: '1.5rem' }}>
        {sessions.map((s) => (
          <article className="card" key={s._id}>
            <h2 style={{ fontSize: '1.3rem' }}>{new Date(s.date).toLocaleString()} — {s.locationName}</h2>
            <p><span className="pill">{s.status}</span></p>
            <ul>{(s.targets || []).map((t) => <li key={t.object?._id || t.object}>{t.object?.name || 'Object'} {t.notes ? `— ${t.notes}` : ''} <button className="btn btn-ghost" style={{ minHeight: 44, padding: '.2rem .7rem' }} onClick={async () => { await api.removeTarget(s._id, t.object?._id || t.object); load(); }}>Remove</button></li>)}</ul>
            <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => { setTargetModal(s); setTargetId(objects[0]?._id || ''); }}>Add target</button>
              <button className="btn" onClick={async () => { await api.updateSession(s._id, { status: s.status === 'planned' ? 'completed' : 'planned' }); load(); }}>{s.status === 'planned' ? 'Mark completed' : 'Reopen'}</button>
              <button className="btn btn-ghost" onClick={async () => { await api.deleteSession(s._id); load(); }}>Delete</button>
            </div>
          </article>
        ))}
        {sessions.length === 0 && <p role="status">No sessions yet — plan your first night above.</p>}
      </div>
      {targetModal && (
        <Modal title={`Add target to ${targetModal.locationName}`} onClose={() => setTargetModal(null)}>
          <div className="field"><label htmlFor="tobj">Object</label><select id="tobj" value={targetId} onChange={(e) => setTargetId(e.target.value)}>{objects.map((o) => <option key={o._id} value={o._id}>{o.name} ({o.catalogueId})</option>)}</select></div>
          <button className="btn btn-primary" onClick={addTarget}>Add target</button>
        </Modal>
      )}
    </main>
  );
}
