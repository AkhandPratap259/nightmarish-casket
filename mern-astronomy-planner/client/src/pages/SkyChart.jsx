import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import StarChart from '../components/StarChart.jsx';

export default function SkyChart() {
  const navigate = useNavigate();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today); const [lat, setLat] = useState(28.6);
  const [data, setData] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const load = async () => {
    setLoading(true); setError('');
    try { setData(await api.visibility(date, lat)); } catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const objects = data ? data.results.map((r) => r.object) : [];
  return (
    <main className="page wrap" id="main">
      <h1>Sky Chart &amp; Visibility</h1>
      <p className="lede">Scores come from real maths: moon phase from the synodic cycle, magnitude, best-viewing month and your latitude.</p>
      <form className="card" onSubmit={(e) => { e.preventDefault(); load(); }} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'end', marginTop: '1.5rem' }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="date">Date</label><input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
        <div className="field" style={{ margin: 0 }}><label htmlFor="lat">Latitude</label><input id="lat" type="number" step="0.1" value={lat} onChange={(e) => setLat(parseFloat(e.target.value))} required /></div>
        <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Scoring…' : 'Score the sky'}</button>
        {data && <p role="status" aria-live="polite" style={{ margin: 0 }}>Moon: <strong>{data.moonPhaseName}</strong> · {data.moonIllumination}% lit</p>}
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <div style={{ marginTop: '1.5rem' }} className="fade-in" key={date + lat}>
        <StarChart objects={objects} onSelect={(o) => navigate(`/objects/${o._id}`)} />
        <p className="lede" style={{ marginTop: '.5rem' }}>Dot size = brightness (bigger = brighter). Colour = type. Click a star to open its detail page.</p>
      </div>
      <h2 style={{ marginTop: '2rem' }}>Visibility ranking</h2>
      {data && (
        <div className="grid" role="list">
          {data.results.slice(0, 12).map((r) => (
            <article className="card" role="listitem" key={r.object._id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div><h3 style={{ margin: 0 }}>{r.object.name} <span className="pill">{r.object.type}</span></h3><p className="lede">{r.object.constellation} · mag {r.object.magnitude} · {r.object.catalogueId}</p></div>
                <p className="stat-num" aria-label={`Visibility score ${r.score} out of 100`}>{r.score}<span style={{ fontSize: '1rem' }}>/100</span></p>
              </div>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${r.score}%` }} /></div>
              <p className="lede" style={{ marginTop: '.6rem' }}>{r.reason}</p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
