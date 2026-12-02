import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    dashboardApi.admin().then(setData).catch((e) => setError(e.message));
  }, [user]);

  if (!user) {
    return (
      <div className="wrap page">
        <div className="page-head"><h1>Hive desk</h1></div>
        <div className="empty"><h3>Sign in first</h3><p><Link to="/login">Sign in</Link> to open the hive desk.</p></div>
      </div>
    );
  }
  if (!['coordinator', 'admin'].includes(user.role)) {
    return (
      <div className="wrap page">
        <div className="page-head"><h1>Hive desk</h1></div>
        <div className="empty">
          <h3>Coordinators only</h3>
          <p>The hive desk is for coordinators and admins. Members use the dashboard instead.</p>
          <Link className="btn btn-primary" to="/dashboard">Go to my dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Hive desk</h1>
        <p className="lede">Coordinator overview — members, live offers, open requests and every exchange with its credit state.</p>
      </div>
      {error && <p className="banner banner-error" role="alert">{error}</p>}
      {!data ? (
        <p className="loading-note">Loading the hive desk…</p>
      ) : (
        <div className="dash-grid">
          <div className="dash-main">
            <div className="card">
              <h2 style={{ fontSize: '1.4rem' }}>Members ({data.users.length})</h2>
              {data.users.map((u) => (
                <div className="ledger-row" key={u._id}>
                  <div>
                    <b>{u.name}</b> <span className="meta">· {u.role} · {u.email}</span>
                    <div className="when">Joined {new Date(u.createdAt).toLocaleDateString('en-GB')}</div>
                  </div>
                  <div>
                    <div className="amt">{u.credits}h</div>
                    <div className="when">{u.creditsReserved > 0 ? `${u.creditsReserved}h held` : 'nothing held'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <aside className="dash-side">
            <div className="card">
              <h2 style={{ fontSize: '1.3rem' }}>Live counts</h2>
              <div className="skill-bars">
                <div className="skill-bar"><span>Offers</span><span /><b style={{ textAlign: 'right' }}>{data.offers.length}</b></div>
                <div className="skill-bar"><span>Requests</span><span /><b style={{ textAlign: 'right' }}>{data.requests.length}</b></div>
                <div className="skill-bar"><span>Exchanges</span><span /><b style={{ textAlign: 'right' }}>{data.exchanges.length}</b></div>
              </div>
            </div>
            <div className="card">
              <h2 style={{ fontSize: '1.3rem' }}>Recent exchanges</h2>
              {data.exchanges.slice(0, 6).map((e) => (
                <div className="ledger-row" key={e._id}>
                  <div>
                    <b>{e.provider?.name} → {e.requester?.name}</b>
                    <div className="when">{new Date(e.createdAt).toLocaleDateString('en-GB')}</div>
                  </div>
                  <div>
                    <div className="amt">{e.hours}h</div>
                    <div className="when">{e.status}</div>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
