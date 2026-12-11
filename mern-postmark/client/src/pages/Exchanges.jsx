import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { exchangesApi, fmtDate, inr } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import ScoreGauge from '../components/ScoreGauge.jsx';

const THEMES = ['Heritage', 'Railway stations', 'Rivers', 'Street food', 'Botanical', 'Bridges', 'Night markets', 'Festivals'];
const REGIONS = ['North', 'South', 'East', 'West', 'Central'];
const LANGS = ['English', 'Hindi', 'Malayalam', 'Bengali', 'Tamil', 'Marathi'];

export default function Exchanges() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exchanges, setExchanges] = useState([]);
  const [filters, setFilters] = useState({ theme: '', region: '', language: '', maxPostage: '', minSlots: '', sort: 'score' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: '', theme: 'Heritage', description: '', region: 'North', language: 'English', slotsTotal: 6, postageInr: 25, closesAt: '' });
  const [formError, setFormError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    exchangesApi.list(filters)
      .then((d) => { setExchanges(d.exchanges); setError(''); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const setFormField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function create(e) {
    e.preventDefault();
    setFormError('');
    try {
      const d = await exchangesApi.create({ ...form, slotsTotal: Number(form.slotsTotal), postageInr: Number(form.postageInr), closesAt: new Date(form.closesAt).toISOString() });
      setCreateOpen(false);
      navigate(`/exchanges/${d.exchange.id}`);
    } catch (err) { setFormError(err.message); }
  }

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <p className="kicker">Open exchanges</p>
      <h1>Find a card worth writing</h1>
      <p className="lede">Scores are personal when you are signed in — theme, language and region come from your profile. Guests see the neutral midpoint, labelled on every factor.</p>
      {(user?.role === 'host' || user?.role === 'admin') && (
        <p><button type="button" className="btn" onClick={() => setCreateOpen(true)}>Open a new exchange</button></p>
      )}
      <form className="filter-bar paper-card" aria-label="Filter exchanges" onSubmit={(e) => e.preventDefault()}>
        <label>Theme
          <select value={filters.theme} onChange={set('theme')}><option value="">All themes</option>{THEMES.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label>Region
          <select value={filters.region} onChange={set('region')}><option value="">All regions</option>{REGIONS.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label>Language
          <select value={filters.language} onChange={set('language')}><option value="">All languages</option>{LANGS.map((t) => <option key={t}>{t}</option>)}</select>
        </label>
        <label>Max postage (₹)
          <input type="number" min="0" value={filters.maxPostage} onChange={set('maxPostage')} placeholder="Any" />
        </label>
        <label>Min slots left
          <input type="number" min="0" value={filters.minSlots} onChange={set('minSlots')} placeholder="Any" />
        </label>
        <label>Sort by
          <select value={filters.sort} onChange={set('sort')}>
            <option value="score">Match score</option>
            <option value="postage">Postage</option>
            <option value="closing">Closing soonest</option>
          </select>
        </label>
      </form>
      {loading && <p className="muted" role="status">Sorting the postbag…</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      {!loading && !error && exchanges.length === 0 && (
        <div className="empty paper-card"><h2>No exchanges match</h2><p>Loosen a filter — the postbag is fuller than this.</p></div>
      )}
      <div className="card-grid">
        {exchanges.map((ex, i) => (
          <article key={ex.id} className={`paper-card exchange-card tilt-${i % 3}`}>
            <span className="tape" aria-hidden="true" />
            <p className="card-kicker">{ex.theme} · {ex.region}</p>
            <h2><Link to={`/exchanges/${ex.id}`}>{ex.title}</Link></h2>
            <p>{ex.description}</p>
            <p className="card-meta">Host {ex.host?.name} · {ex.language} · {ex.slotsLeft}/{ex.slotsTotal} slots · {inr(ex.postageInr)} · closes {fmtDate(ex.closesAt)}</p>
            <div className="card-foot">
              <ScoreGauge score={ex.score} size="sm" />
              <Link className="btn btn-small" to={`/exchanges/${ex.id}`}>View &amp; claim</Link>
            </div>
          </article>
        ))}
      </div>
      <Modal open={createOpen} title="Open a new exchange" onClose={() => setCreateOpen(false)}>
        <form onSubmit={create} className="form">
          {formError && <p className="alert" role="alert">{formError}</p>}
          <label>Title<input required value={form.title} onChange={setFormField('title')} placeholder="e.g. Old-city gates" /></label>
          <label>Theme
            <select value={form.theme} onChange={setFormField('theme')}>{THEMES.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label>Prompt<textarea rows="3" value={form.description} onChange={setFormField('description')} placeholder="What should senders write or draw?" /></label>
          <div className="form-row">
            <label>Region<select value={form.region} onChange={setFormField('region')}>{REGIONS.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Language<select value={form.language} onChange={setFormField('language')}>{LANGS.map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <div className="form-row">
            <label>Slots<input type="number" min="1" max="50" required value={form.slotsTotal} onChange={setFormField('slotsTotal')} /></label>
            <label>Postage (₹)<input type="number" min="0" required value={form.postageInr} onChange={setFormField('postageInr')} /></label>
            <label>Closes<input type="date" required value={form.closesAt} onChange={setFormField('closesAt')} /></label>
          </div>
          <button type="submit" className="btn">Open exchange</button>
        </form>
      </Modal>
    </main>
  );
}
