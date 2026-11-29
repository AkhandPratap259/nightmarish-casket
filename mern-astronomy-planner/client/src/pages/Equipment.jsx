import { useEffect, useState } from 'react';
import { api } from '../api.js';
export default function Equipment() {
  const [items, setItems] = useState([]); const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', type: 'telescope', apertureMm: '', focalLengthMm: '', notes: '' });
  const load = async () => { try { setItems(await api.equipment()); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); }, []);
  const create = async (e) => { e.preventDefault(); setError(''); try { await api.createEquipment({ ...form, apertureMm: form.apertureMm ? +form.apertureMm : undefined, focalLengthMm: form.focalLengthMm ? +form.focalLengthMm : undefined }); setForm({ name: '', type: 'telescope', apertureMm: '', focalLengthMm: '', notes: '' }); load(); } catch (err) { setError(err.message); } };
  return (
    <main className="page wrap" id="main">
      <h1>Equipment</h1>
      <p className="lede">Your telescopes, eyepieces, mounts, filters and cameras.</p>
      <form className="card" onSubmit={create} style={{ marginTop: '1.5rem' }}>
        <div className="field"><label htmlFor="ename">Name</label><input id="ename" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. 8-inch Dobsonian" /></div>
        <div className="grid grid-2">
          <div className="field"><label htmlFor="etype">Type</label><select id="etype" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="telescope">Telescope</option><option value="eyepiece">Eyepiece</option><option value="mount">Mount</option><option value="filter">Filter</option><option value="camera">Camera</option></select></div>
          <div className="field"><label htmlFor="eap">Aperture (mm)</label><input id="eap" type="number" value={form.apertureMm} onChange={(e) => setForm({ ...form, apertureMm: e.target.value })} /></div>
          <div className="field"><label htmlFor="efl">Focal length (mm)</label><input id="efl" type="number" value={form.focalLengthMm} onChange={(e) => setForm({ ...form, focalLengthMm: e.target.value })} /></div>
        </div>
        <div className="field"><label htmlFor="enotes">Notes</label><input id="enotes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit">Add equipment</button>
      </form>
      <div className="grid grid-3" style={{ marginTop: '1.5rem' }}>
        {items.map((it) => (
          <article className="card" key={it._id}><p className="pill">{it.type}</p><h2 style={{ fontSize: '1.2rem' }}>{it.name}</h2>
            <p className="lede">{it.apertureMm ? `Aperture ${it.apertureMm}mm · ` : ''}{it.focalLengthMm ? `Focal length ${it.focalLengthMm}mm` : ''}</p>
            {it.notes && <p>{it.notes}</p>}
            <button className="btn btn-ghost" onClick={async () => { await api.deleteEquipment(it._id); load(); }}>Delete</button>
          </article>
        ))}
        {items.length === 0 && <p role="status">No equipment yet.</p>}
      </div>
    </main>
  );
}
