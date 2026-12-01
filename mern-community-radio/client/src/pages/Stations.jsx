import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { stationsApi } from '../api';

export default function Stations() {
  const { user } = useAuth();
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', callSign: '', frequency: '', city: '', tagline: '', format: 'Community', colour: '#33ff66' });
  const [busy, setBusy] = useState(false);

  function load() {
    stationsApi.list()
      .then(setStations)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function create(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await stationsApi.create(form);
      setForm({ name: '', callSign: '', frequency: '', city: '', tagline: '', format: 'Community', colour: '#33ff66' });
      setShowForm(false);
      load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="page page-in">
      <div className="page-head">
        <div>
          <p className="kicker">THE DIAL</p>
          <h1>Stations</h1>
          <p className="page-lede">Every community station on Airwave, with its weekly show count.</p>
        </div>
        {user?.role === 'manager' && (
          <button className="btn btn-solid" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Close form' : '+ Launch a station'}
          </button>
        )}
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {showForm && (
        <form className="panel-form" onSubmit={create} aria-label="Launch a station">
          <div className="form-grid">
            <div className="field">
              <label htmlFor="st-name">Station name</label>
              <input id="st-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} />
            </div>
            <div className="field">
              <label htmlFor="st-call">Call sign</label>
              <input id="st-call" value={form.callSign} onChange={(e) => setForm({ ...form, callSign: e.target.value })} required maxLength={8} placeholder="RAZM" />
            </div>
            <div className="field">
              <label htmlFor="st-freq">Frequency</label>
              <input id="st-freq" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} required maxLength={20} placeholder="98.4 FM" />
            </div>
            <div className="field">
              <label htmlFor="st-city">City</label>
              <input id="st-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required maxLength={60} />
            </div>
            <div className="field">
              <label htmlFor="st-format">Format</label>
              <select id="st-format" value={form.format} onChange={(e) => setForm({ ...form, format: e.target.value })}>
                {['Music', 'Talk', 'Community', 'Mixed'].map((f) => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="st-colour">Dial colour</label>
              <input id="st-colour" type="color" value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} />
            </div>
            <div className="field field-wide">
              <label htmlFor="st-tag">Tagline</label>
              <input id="st-tag" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} maxLength={160} />
            </div>
          </div>
          <button className="btn btn-solid" type="submit" disabled={busy}>{busy ? 'Launching…' : 'Launch station'}</button>
        </form>
      )}

      {loading ? (
        <p className="loading-note" role="status">Tuning the dial…</p>
      ) : stations.length === 0 ? (
        <p className="empty-note">No stations yet — a manager can launch the first one.</p>
      ) : (
        <div className="station-cards">
          {stations.map((st) => (
            <article className="station-card" key={st._id}>
              <div className="station-freq" style={{ '--st-colour': st.colour }}>{st.frequency}</div>
              <h2>{st.name}</h2>
              <p className="station-city">{st.callSign} · {st.city} · {st.format} · {st.weeklyShows} shows a week</p>
              <p>{st.tagline}</p>
              <Link className="btn btn-ghost" to={`/stations/${st._id}`}>Open station →</Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
