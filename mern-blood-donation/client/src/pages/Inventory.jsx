import { useEffect, useState } from 'react';
import { api } from '../api.js';
import GroupChart from '../components/GroupChart.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { showToast } from '../components/Toast.jsx';
import { BLOOD_GROUPS, SAMPLE_NOTE } from '../data/content.js';

export default function Inventory() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [units, setUnits] = useState([]);
  const [filter, setFilter] = useState({ bloodGroup: '', status: '' });
  const [error, setError] = useState('');

  async function load() {
    try {
      const [s, u] = await Promise.all([
        api('/inventory/summary'),
        api(`/inventory?${new URLSearchParams(Object.fromEntries(Object.entries(filter).filter(([, v]) => v))).toString()}`)
      ]);
      setSummary(s);
      setUnits(u.items || []);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, [filter]);

  async function sweep() {
    try {
      const r = await api('/inventory/expire-sweep', { method: 'POST' });
      showToast(`${r.modifiedCount} unit(s) marked expired.`);
      load();
    } catch (e) { setError(e.message); }
  }

  const now = Date.now();
  return (
    <>
      <h1 style={{ marginTop: 28 }}>Blood inventory</h1>
      <p className="muted">Every unit carries a 42-day shelf life. <span className="sample-note">{SAMPLE_NOTE}</span></p>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="bento">
        <section className="panel span-4" aria-labelledby="stock-title">
          <h2 id="stock-title" style={{ fontSize: '1.4rem' }}>Available units by group</h2>
          {summary ? <GroupChart perGroup={summary.perGroup} /> : <p className="muted">Loading…</p>}
        </section>
        <section className="panel span-2" aria-labelledby="alerts-title">
          <h2 id="alerts-title" style={{ fontSize: '1.4rem' }}>Stock alerts</h2>
          {summary?.perGroup.filter((g) => g.lowStock).map((g) => (
            <p key={g.bloodGroup}><span className="group-chip" style={{ background: '#f5a524', minWidth: 36, minHeight: 36, fontSize: '1rem' }}>{g.bloodGroup}</span> Low stock — only {g.available} available.</p>
          ))}
          {summary && !summary.perGroup.some((g) => g.lowStock) && <p className="success-text">No low-stock groups.</p>}
          {user?.role === 'admin' && <button className="btn btn-ghost" type="button" onClick={sweep}>Run expiry sweep</button>}
        </section>
      </div>

      <div className="filters" role="search" aria-label="Filter units">
        <select aria-label="Blood group" value={filter.bloodGroup} onChange={(e) => setFilter({ ...filter, bloodGroup: e.target.value })}>
          <option value="">All groups</option>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select aria-label="Status" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
          <option value="">Any status</option><option value="available">Available</option><option value="reserved">Reserved</option><option value="used">Used</option><option value="expired">Expired</option>
        </select>
        <span className="muted">{units.length} unit(s)</span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead><tr><th>Group</th><th>Bank</th><th>City</th><th>Collected</th><th>Expires</th><th>Status</th></tr></thead>
          <tbody>
            {units.map((u) => {
              const daysLeft = u.expiryDate ? Math.ceil((new Date(u.expiryDate) - now) / 86400000) : null;
              return (
                <tr key={u._id}>
                  <td><strong>{u.bloodGroup}</strong></td>
                  <td>{u.bankName}</td><td>{u.city}</td>
                  <td>{new Date(u.collectedDate).toLocaleDateString('en-GB')}</td>
                  <td>{u.expiryDate ? new Date(u.expiryDate).toLocaleDateString('en-GB') : '—'}{daysLeft !== null && u.status === 'available' && daysLeft <= 7 ? ` ⚠ ${daysLeft}d left` : ''}</td>
                  <td><span className={`badge badge-${u.status === 'available' ? 'open' : u.status === 'used' ? 'fulfilled' : 'expired'}`}>{u.status}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
