import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, API_BASE } from '../api.js';
import SwipeCard from '../components/SwipeCard.jsx';
import Modal from '../components/Modal.jsx';
import { showToast } from '../components/Toast.jsx';
import { BLOOD_GROUPS, SAMPLE_NOTE } from '../data/content.js';

const URGENCY_ORDER = { critical: 0, urgent: 1, routine: 2 };

export default function Requests() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ bloodGroup: '', urgency: '', city: '', status: '' });
  const [dismissed, setDismissed] = useState([]);
  const [respondTarget, setRespondTarget] = useState(null);
  const [units, setUnits] = useState(1);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function load() {
    try {
      const q = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([, v]) => v)));
      const data = await api(`/requests?${q.toString()}`);
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, [filters]);

  // Live updates: new/changed requests arrive over socket.io.
  useEffect(() => {
    const socket = io(API_BASE.replace('/api', ''), { transports: ['websocket', 'polling'] });
    socket.on('request:created', () => load());
    socket.on('request:updated', () => load());
    return () => socket.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = [...items]
    .filter((r) => !dismissed.includes(r._id))
    .sort((a, b) => URGENCY_ORDER[a.urgency] - URGENCY_ORDER[b.urgency] || new Date(b.createdAt) - new Date(a.createdAt));

  async function respond() {
    try {
      await api(`/requests/${respondTarget._id}/respond`, { method: 'POST', body: { units } });
      showToast(`Thank you — ${units} unit(s) pledged for ${respondTarget.bloodGroup}.`);
      setRespondTarget(null);
      load();
    } catch (e) { setError(e.message); }
  }

  return (
    <>
      <h1 style={{ marginTop: 28 }}>Urgent blood requests</h1>
      <p className="muted">Critical requests first — the board is live and ages visibly. <span className="sample-note">{SAMPLE_NOTE}</span></p>
      <div className="filters" role="search" aria-label="Filter requests">
        <select aria-label="Blood group" value={filters.bloodGroup} onChange={(e) => setFilters({ ...filters, bloodGroup: e.target.value })}>
          <option value="">All groups</option>
          {BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select aria-label="Urgency" value={filters.urgency} onChange={(e) => setFilters({ ...filters, urgency: e.target.value })}>
          <option value="">Any urgency</option>
          <option value="critical">Critical</option><option value="urgent">Urgent</option><option value="routine">Routine</option>
        </select>
        <input aria-label="City" placeholder="City" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
        <select aria-label="Status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">Any status</option>
          <option value="open">Open</option><option value="partially-fulfilled">Partially fulfilled</option><option value="fulfilled">Fulfilled</option>
        </select>
        <span className="muted">{total} request(s)</span>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      {visible.length === 0 ? (
        <p className="muted">No requests match these filters right now.</p>
      ) : (
        <div className="card-grid">
          {visible.map((r) => (
            <SwipeCard key={r._id} label={`Blood request ${r.bloodGroup} at ${r.hospitalName}`}
              onSwipeRight={() => setRespondTarget(r)}
              onSwipeLeft={() => setDismissed((d) => [...d, r._id])}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <span className="group-chip" style={{ background: '#e5484d' }}>{r.bloodGroup}</span>
                <span className={`badge badge-${r.urgency}`}>{r.urgency}</span>
              </div>
              <h3 style={{ fontSize: '1.2rem', marginTop: 12 }}>{r.hospitalName}</h3>
              <p>{r.unitsFulfilled}/{r.unitsNeeded} units · {r.city} · needed by {new Date(r.neededBy).toLocaleDateString('en-GB')}</p>
              <p className="muted">Waiting {r.ageHours ?? Math.floor((Date.now() - new Date(r.createdAt)) / 3600000)}h · <span className={`badge badge-${r.status}`}>{r.status}</span></p>
              {r.notes && <p>{r.notes}</p>}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-primary btn-sm" type="button" onClick={() => setRespondTarget(r)} disabled={r.status === 'fulfilled' || r.status === 'cancelled'}>Respond</button>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => navigate(`/requests/${r._id}`)}>Details &amp; matches</button>
              </div>
            </SwipeCard>
          ))}
        </div>
      )}
      {respondTarget && (
        <Modal title={`Respond to ${respondTarget.bloodGroup} request`} onClose={() => setRespondTarget(null)}>
          <p>{respondTarget.hospitalName} · {respondTarget.city} · {respondTarget.unitsNeeded - respondTarget.unitsFulfilled} unit(s) still needed.</p>
          <div className="field">
            <label htmlFor="units">Units you can give</label>
            <input id="units" type="number" min="1" max={respondTarget.unitsNeeded - respondTarget.unitsFulfilled} value={units} onChange={(e) => setUnits(Number(e.target.value))} />
          </div>
          <button className="btn btn-primary" type="button" onClick={respond}>Pledge {units} unit(s)</button>
        </Modal>
      )}
      <p style={{ marginTop: 20 }}><Link to="/camps">Prefer to donate at a camp instead? →</Link></p>
    </>
  );
}
