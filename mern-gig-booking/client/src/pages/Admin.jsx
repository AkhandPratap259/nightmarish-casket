import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Admin() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    dashboardApi.admin()
      .then((d) => { setData(d); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  if (!user) return <div className="page"><div className="wrap"><p className="alert info">Sign in as an admin to see the overview.</p><Link className="btn primary" to="/login">Sign in</Link></div></div>;
  if (user.role !== 'admin') return <div className="page"><div className="wrap"><p className="alert error" role="alert">This page is for admins only.</p><Link className="btn" to="/">Back home</Link></div></div>;

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="kicker">Admin overview</span>
          <h1>Admin</h1>
          <p className="lede">Platform totals — counts only, no personal data beyond what is needed to run the board.</p>
        </div>
        {loading && <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Loading the overview…</p>}
        {error && <p className="alert error" role="alert">{error}</p>}
        {data && (
          <section className="panels" aria-label="Platform totals">
            {[
              ['Users', data.users, 'var(--sky)'],
              ['Venues', data.venues, 'var(--peach)'],
              ['Gigs', data.gigs, 'var(--clay-4)'],
              ['Applications', data.applications, 'var(--mint)']
            ].map(([label, value, bg]) => (
              <div key={label} className="panel third clay" style={{ background: bg }}>
                <p className="panel-title"><span className="dot" />{label}</p>
                <p style={{ fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '3rem', margin: 0 }}>{value}</p>
              </div>
            ))}
            <div className="panel clay">
              <p className="panel-title"><span className="dot" />Gigs by status</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {Object.entries(data.gigsByStatus).map(([s, n]) => (
                  <li key={s} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid rgba(20,33,61,.12)', padding: '6px 0' }}>
                    <span className={`status-pill ${s}`}>{s}</span><b>{n}</b>
                  </li>
                ))}
              </ul>
            </div>
            <div className="panel clay">
              <p className="panel-title"><span className="dot" />Applications by status</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {Object.entries(data.appsByStatus).map(([s, n]) => (
                  <li key={s} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid rgba(20,33,61,.12)', padding: '6px 0' }}>
                    <span className={`status-pill ${s}`}>{s}</span><b>{n}</b>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
