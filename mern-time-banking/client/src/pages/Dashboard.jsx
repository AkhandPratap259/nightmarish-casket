import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, ledgerApi } from '../api';
import { useAuth } from '../context/AuthContext';
import CreditChart from '../components/CreditChart.jsx';

const TYPE_LABEL = {
  welcome: 'Welcome credits',
  earn: 'Earned',
  spend: 'Spent',
  hold: 'Held in escrow',
  release: 'Hold released',
  adjust: 'Adjustment'
};

export default function Dashboard() {
  const { user } = useAuth();
  const [me, setMe] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (!user) return;
    dashboardApi.me().then(setMe).catch((e) => setError(e.message));
    ledgerApi.me().then(setLedger).catch((e) => setError(e.message));
  }, [user]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const onUpdate = () => load();
    window.addEventListener('hive:update', onUpdate);
    return () => window.removeEventListener('hive:update', onUpdate);
  }, [load]);

  if (!user) {
    return (
      <div className="wrap page">
        <div className="page-head"><h1>Dashboard</h1></div>
        <div className="empty">
          <h3>Sign in to see your dashboard</h3>
          <p>Your balance, credit history and ledger live here.</p>
          <Link className="btn btn-primary" to="/login">Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Your hive dashboard</h1>
        <p className="lede">Every credit is accounted for — the ledger below is the same one the server settles from.</p>
      </div>
      {error && <p className="banner banner-error" role="alert">{error}</p>}

      <div className="dash-grid">
        <div className="dash-main">
          <div className="balance-hero">
            <h2 style={{ marginBottom: 4 }}>Your time balance</h2>
            <p style={{ opacity: 0.85, marginBottom: 14 }}>
              {user.creditsReserved > 0
                ? `${user.creditsReserved}h held in escrow for confirmed exchanges — it returns if they cancel.`
                : 'No credits held right now — confirm an exchange to escrow hours.'}
            </p>
            <div className="balance-big">{ledger?.balance ?? user.credits}<small> hrs spendable</small></div>
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <Link className="btn btn-lime btn-sm" to="/offers">Spend an hour</Link>
              <Link className="btn btn-sm" style={{ background: '#fff' }} to="/requests">Earn an hour</Link>
            </div>
          </div>

          <div className="card chart-card">
            <h2 style={{ fontSize: '1.4rem' }}>Balance over time</h2>
            <CreditChart series={ledger?.series || []} />
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.4rem' }}>Credit ledger</h2>
            {!ledger ? (
              <p className="loading-note">Loading your ledger…</p>
            ) : ledger.entries.length === 0 ? (
              <p className="meta">No ledger entries yet — your welcome credits will appear here.</p>
            ) : (
              <div aria-live="polite">
                {ledger.entries.map((e) => (
                  <div className="ledger-row" key={e._id}>
                    <div>
                      <b>{TYPE_LABEL[e.type] || e.type}</b>
                      <div className="meta">{e.note}</div>
                      <div className="when">{new Date(e.createdAt).toLocaleString('en-GB')}</div>
                    </div>
                    <div>
                      <div className={`amt ${e.hours >= 0 ? 'amt-pos' : 'amt-neg'}`}>
                        {e.hours >= 0 ? '+' : ''}{e.hours}h
                      </div>
                      <div className="when">balance {e.balanceAfter}h</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="dash-side">
          <div className="card">
            <h2 style={{ fontSize: '1.3rem' }}>Your hive numbers</h2>
            {!me ? (
              <p className="loading-note">Loading…</p>
            ) : (
              <div className="skill-bars">
                <div className="skill-bar"><span>Offers live</span><span /><b style={{ textAlign: 'right' }}>{me.myOffers}</b></div>
                <div className="skill-bar"><span>Requests open</span><span /><b style={{ textAlign: 'right' }}>{me.myRequests}</b></div>
                <div className="skill-bar"><span>Hours given</span><span /><b style={{ textAlign: 'right' }}>{me.hoursGiven}h</b></div>
                <div className="skill-bar"><span>Hours received</span><span /><b style={{ textAlign: 'right' }}>{me.hoursReceived}h</b></div>
                <div className="skill-bar"><span>Exchanges pending</span><span /><b style={{ textAlign: 'right' }}>{me.pending}</b></div>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              <Link className="btn btn-sm btn-primary" to="/exchanges">My exchanges</Link>
              <Link className="btn btn-sm btn-ghost" to="/offers">Browse offers</Link>
            </div>
          </div>
          <div className="card" style={{ background: 'var(--chrome)' }}>
            <h2 style={{ fontSize: '1.3rem' }}>How credits work</h2>
            <p style={{ marginBottom: 8 }}>1 credit = 1 hour of help. New members start with 3.</p>
            <p style={{ marginBottom: 8 }}>Confirming an exchange <b>holds</b> the hours — they leave your balance but are not spent yet.</p>
            <p style={{ margin: 0 }}>Completing moves them to the helper. Cancelling returns them in full.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
