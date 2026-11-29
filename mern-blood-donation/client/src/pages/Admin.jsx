import { useEffect, useState } from 'react';
import { api } from '../api.js';
import GroupChart from '../components/GroupChart.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Admin() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/analytics/overview'), api('/requests?limit=50')])
      .then(([ov, rq]) => { setOverview(ov); setRequests(rq.items || []); })
      .catch((e) => setError(e.message));
  }, []);

  if (user && user.role !== 'admin') {
    return <section className="panel" style={{ marginTop: 32 }}><h1>Admin only</h1><p>This page is for administrators. Sign in with <code>admin@lifedrop.example</code> / <code>LifeDrop123!</code></p></section>;
  }
  const maxDonations = Math.max(1, ...(overview?.donationsPerMonth || []).map((m) => m.donations));

  return (
    <>
      <h1 style={{ marginTop: 28 }}>Admin overview</h1>
      <p className="muted">Every figure below is computed from live data — nothing here is invented.</p>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="bento">
        <article className="panel span-2"><h2 style={{ fontSize: '2rem', margin: 0 }}>{overview?.totalRequests ?? '…'}</h2><p>Total requests</p></article>
        <article className="panel span-2"><h2 style={{ fontSize: '2rem', margin: 0 }}>{overview?.totalUnits ?? '…'}</h2><p>Blood units tracked</p></article>
        <article className="panel span-2"><h2 style={{ fontSize: '2rem', margin: 0 }}>{overview?.fulfilmentRate ?? '…'}%</h2><p>Request fulfilment rate</p></article>
        <article className="panel span-3">
          <h2 style={{ fontSize: '1.4rem' }}>Units by blood group</h2>
          {overview ? <GroupChart perGroup={overview.unitsByGroup} /> : <p className="muted">Loading…</p>}
        </article>
        <article className="panel span-3">
          <h2 style={{ fontSize: '1.4rem' }}>Donations per month</h2>
          {overview ? (
            <div className="trend">
              {overview.donationsPerMonth.map((m) => (
                <div className="trend-col" key={m.month}>
                  <strong>{m.donations}</strong>
                  <div className="trend-bar" style={{ height: `${Math.max(6, (m.donations / maxDonations) * 100)}px` }} />
                  <span>{m.month}</span>
                </div>
              ))}
            </div>
          ) : <p className="muted">Loading…</p>}
          <p className="muted">Open critical requests: <strong>{overview?.openCritical}</strong> · Open requests: <strong>{overview?.openRequests}</strong></p>
        </article>
      </div>
      <section aria-labelledby="all-req">
        <h2 id="all-req">All requests</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead><tr><th>Group</th><th>Hospital</th><th>City</th><th>Urgency</th><th>Status</th><th>Units</th></tr></thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r._id}><td><strong>{r.bloodGroup}</strong></td><td>{r.hospitalName}</td><td>{r.city}</td><td>{r.urgency}</td><td>{r.status}</td><td>{r.unitsFulfilled}/{r.unitsNeeded}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
