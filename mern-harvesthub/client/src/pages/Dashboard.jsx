import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { STATUS_LABELS, dashboardApi, inr } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [feed, setFeed] = useState([]);
  useEffect(() => {
    dashboardApi.analytics().then(setData).catch((err) => setError(err.message));
  }, []);
  useEffect(() => {
    const socket = io();
    socket.emit('join');
    const push = (msg) => setFeed((f) => [{ ...msg, at: new Date().toLocaleTimeString('en-GB') }, ...f].slice(0, 12));
    socket.on('order:created', (o) => push({ text: `New order — ${o.qty} × ${o.box}` }));
    socket.on('order:status', (o) => push({ text: `Order moved to ${STATUS_LABELS[o.status] || o.status}` }));
    socket.on('order:cancelled', () => push({ text: 'An order was cancelled — stock returned' }));
    socket.on('box:stock', (b) => push({ text: `Box stock updated — ${b.stock} left` }));
    return () => socket.disconnect();
  }, []);
  if (!user) return (<div className="page"><div className="wrap"><h1>Dashboard</h1><p>Sign in to see the market numbers.</p><p><Link className="btn btn-red" to="/login">Sign in</Link></p></div></div>);
  if (error) return (<div className="page"><div className="wrap"><p className="error-box" role="alert">{error}</p></div></div>);
  if (!data) return (<div className="page"><div className="wrap"><p className="loading-state">Loading the dashboard…</p></div></div>);
  const maxSaving = Math.max(1, ...data.priceCompare.map((p) => p.saving));
  return (
    <div className="page">
      <div className="wrap">
        <span className="eyebrow">The desk · Live figures</span>
        <h1>Market dashboard</h1>
        <ul className="stat-strip">
          <li><strong>{data.counts.farms}</strong><span>partner farms</span></li>
          <li><strong>{data.counts.boxes}</strong><span>boxes this week</span></li>
          <li><strong>{data.counts.boxesLeft}</strong><span>boxes still left</span></li>
          <li><strong>{data.counts.orders}</strong><span>orders placed</span></li>
          <li><strong>{inr(data.revenue)}</strong><span>revenue (live orders)</span></li>
          <li><strong>{data.avgFreshness}/100</strong><span>average freshness</span></li>
        </ul>
        <div className="dash-grid">
          <section className="panel">
            <h2>Orders by status</h2>
            {Object.keys(data.byStatus).length === 0 ? <p className="lane-empty">No orders yet.</p> : (
              <ul className="status-bars">
                {Object.entries(data.byStatus).map(([s, n]) => (
                  <li key={s}>
                    <span>{STATUS_LABELS[s] || s}</span>
                    <span className="status-track"><span style={{ width: `${Math.min(100, n * 25)}%` }} /></span>
                    <strong>{n}</strong>
                  </li>
                ))}
              </ul>
            )}
            <h2>Freshest boxes</h2>
            <ol className="top-list">
              {data.topFresh.map((b) => <li key={b.id}><span>{b.name}</span><strong>{b.score}/100</strong></li>)}
            </ol>
          </section>
          <section className="panel">
            <h2>Price vs the mandi — savings per box</h2>
            <p className="drop-hint">How much cheaper each box is than the local market rate. Drawn from the boxes live in the market.</p>
            <ul className="price-bars">
              {data.priceCompare.map((p) => (
                <li key={p.name}>
                  <span className="price-name">{p.name}</span>
                  <span className="price-track"><span style={{ width: `${Math.max(4, (p.saving / maxSaving) * 100)}%` }} /></span>
                  <span className="price-vals">{inr(p.price)} vs {inr(p.marketPrice)} · save {inr(p.saving)}</span>
                </li>
              ))}
            </ul>
            <h2>Boxes &amp; orders by farm</h2>
            <ul className="farm-rows">
              {data.byFarm.map((f) => <li key={f.farm}><span>{f.farm}</span><span>{f.boxes} boxes · {f.orders} orders</span></li>)}
            </ul>
          </section>
          <section className="panel">
            <h2>Live feed</h2>
            {feed.length === 0 ? <p className="lane-empty">Orders, stock changes and status moves will appear here as they happen.</p> : (
              <ul className="feed-list">
                {feed.map((f, i) => <li key={i}><span>{f.at}</span> {f.text}</li>)}
              </ul>
            )}
            <h2>Recent orders</h2>
            <ul className="recent-list">
              {data.recentOrders.map((o) => <li key={o.id}><span>{o.box} × {o.qty}</span><span>{inr(o.total)} · {STATUS_LABELS[o.status] || o.status}</span></li>)}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
