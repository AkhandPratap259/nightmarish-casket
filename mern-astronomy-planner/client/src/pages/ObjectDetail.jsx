import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import { TYPE_COLOURS } from '../config.js';
export default function ObjectDetail() {
  const { id } = useParams(); const [o, setO] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.object(id).then(setO).catch((e) => setError(e.message)); }, [id]);
  if (error) return <main className="page wrap" id="main"><p className="error" role="alert">{error}</p><p><Link to="/objects">← Back to catalogue</Link></p></main>;
  if (!o) return <main className="page wrap" id="main"><p role="status">Loading…</p></main>;
  return (
    <main className="page wrap" id="main">
      <p><Link to="/objects">← Back to catalogue</Link></p>
      <h1>{o.name}</h1>
      <p><span className="pill" style={{ color: TYPE_COLOURS[o.type] }}>{o.type}</span> <span className="pill">{o.catalogueId}</span> <span className="pill">{o.difficulty}</span></p>
      <div className="grid grid-2" style={{ marginTop: '1.5rem' }}>
        <section className="card"><h2>About</h2><p className="lede">{o.description}</p><p className="lede">Constellation: {o.constellation}</p></section>
        <section className="card"><h2>Position &amp; brightness</h2><ul><li>Magnitude: {o.magnitude}</li><li>Right ascension: {o.raHours} hours</li><li>Declination: {o.decDeg}°</li><li>Best viewing month: {o.bestMonth}</li></ul><p style={{ marginTop: '1rem' }}><Link className="btn btn-primary" to="/sky">Score it for tonight →</Link></p></section>
      </div>
    </main>
  );
}
