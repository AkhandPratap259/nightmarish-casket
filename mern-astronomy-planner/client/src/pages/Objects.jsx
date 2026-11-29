import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { TYPE_COLOURS } from '../config.js';

export default function Objects() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]); const [search, setSearch] = useState(''); const [type, setType] = useState(''); const [error, setError] = useState('');
  const load = async () => { try { const d = await api.objects({ search, type, limit: 50 }); setItems(d.items); } catch (e) { setError(e.message); } };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [type]);
  return (
    <main className="page wrap" id="main">
      <h1>Celestial Objects</h1>
      <form className="card" onSubmit={(e) => { e.preventDefault(); load(); }} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'end' }}>
        <div className="field" style={{ margin: 0, flex: 1, minWidth: 200 }}><label htmlFor="search">Search name, catalogue or constellation</label><input id="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. M31, Orion…" /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="type">Type</label><select id="type" value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option><option value="planet">Planet</option><option value="nebula">Nebula</option><option value="galaxy">Galaxy</option><option value="cluster">Cluster</option><option value="star">Star</option></select></div>
        <button className="btn btn-primary" type="submit">Search</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="masonry" style={{ marginTop: '1.5rem' }}>
        {items.map((o) => (
          <article className="card" key={o._id} onClick={() => navigate(`/objects/${o._id}`)} style={{ cursor: 'pointer' }} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/objects/${o._id}`); }}>
            <p><span className="pill" style={{ color: TYPE_COLOURS[o.type] }}>{o.type}</span> <span className="pill">{o.catalogueId}</span></p>
            <h2 style={{ fontSize: '1.4rem' }}>{o.name}</h2>
            <p className="lede">{o.constellation} · mag {o.magnitude} · RA {o.raHours}h · Dec {o.decDeg}° · best month {o.bestMonth}</p>
            <p className="lede">{o.description}</p>
            <Link to={`/objects/${o._id}`}>Open detail →</Link>
          </article>
        ))}
      </div>
      {items.length === 0 && <p role="status">No objects match — try clearing the filters.</p>}
    </main>
  );
}
