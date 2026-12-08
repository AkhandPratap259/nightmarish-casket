import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { STATUS_LABELS, STATUS_ORDER, inr, ordersApi } from '../api.js';
import { useAuth } from '../App.jsx';
import HoldButton from '../components/HoldButton.jsx';
import Modal from '../components/Modal.jsx';

const LANES = [...STATUS_ORDER, 'cancelled'];

// D16 swipe: drag a card right past 80px to advance it one lane (farmers
// and admins only). Buttons do the same for keyboard and pointer users.
function OrderCard({ order, canAdvance, onAdvance, canCancel, onCancelAsk }) {
  const cardRef = useRef(null);
  const dragRef = useRef(null);
  const onPointerDown = (e) => {
    if (!canAdvance || order.status === 'delivered') return;
    dragRef.current = { x: e.clientX, moved: false };
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) d.moved = true;
    if (cardRef.current) cardRef.current.style.transform = `translateX(${Math.max(-40, Math.min(90, dx))}px)`;
  };
  const onPointerUp = (e) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (cardRef.current) cardRef.current.style.transform = '';
    if (d.moved && dx > 80) onAdvance(order);
  };
  return (
    <article
      className="order-card"
      ref={cardRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { dragRef.current = null; if (cardRef.current) cardRef.current.style.transform = ''; }}
    >
      <h3>{order.box?.name || 'Box removed'}</h3>
      <p className="order-meta">{order.qty} × {inr(order.unitPrice)} = <strong>{inr(order.total)}</strong></p>
      <p className="order-meta">{order.user?.name || '—'}{order.deliveryDay ? ` · ${order.deliveryDay}` : ''}{order.address ? ` · ${order.address}` : ''}</p>
      <div className="order-actions">
        {canAdvance && order.status !== 'delivered' && (
          <button type="button" className="btn btn-sm" onClick={() => onAdvance(order)}>Move to {STATUS_LABELS[STATUS_ORDER[STATUS_ORDER.indexOf(order.status) + 1]]}</button>
        )}
        {canCancel && (order.status === 'ordered' || order.status === 'packed') && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => onCancelAsk(order)}>Cancel</button>
        )}
      </div>
      {canAdvance && order.status !== 'delivered' && <p className="swipe-hint">Drag right to advance →</p>}
    </article>
  );
}

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const load = () => ordersApi.list({}).then(setOrders).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const socket = io();
    socket.emit('join');
    socket.on('order:status', load);
    socket.on('order:created', load);
    socket.on('order:cancelled', load);
    return () => socket.disconnect();
  }, []);
  const canAdvance = user && (user.role === 'farmer' || user.role === 'admin');
  const advance = async (order) => {
    setError(''); setNotice('');
    try { await ordersApi.advance(order._id); setNotice(`${order.box?.name} moved to ${STATUS_LABELS[STATUS_ORDER[STATUS_ORDER.indexOf(order.status) + 1]]}.`); load(); }
    catch (err) { setError(err.message); }
  };
  const cancel = async (order) => {
    setError('');
    try { await ordersApi.cancel(order._id); setNotice(`${order.box?.name} cancelled — stock returned to the box.`); setCancelTarget(null); load(); }
    catch (err) { setError(err.message); setCancelTarget(null); }
  };
  if (!user) return (<div className="page"><div className="wrap"><h1>Your orders</h1><p>Sign in to see your boxes on the pipeline.</p><p><Link className="btn btn-red" to="/login">Sign in</Link></p></div></div>);
  return (
    <div className="page">
      <div className="wrap">
        <span className="eyebrow">The pipeline · Live</span>
        <h1>Orders</h1>
        <p className="page-sub">Every order travels four lanes: ordered → packed → out for delivery → delivered. Farmers and admins move boxes along; customers can cancel while a box is still ordered or packed. Drag a card right to advance it.</p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {notice && <p className="success-box" role="status">{notice}</p>}
        <div className="kanban">
          {LANES.map((lane) => {
            const laneOrders = orders.filter((o) => o.status === lane);
            return (
              <section className="lane" key={lane} aria-label={`${STATUS_LABELS[lane]} lane`}>
                <h2>{STATUS_LABELS[lane]} <span className="lane-count">{laneOrders.length}</span></h2>
                {laneOrders.length === 0 ? (
                  <p className="lane-empty">Nothing here yet.</p>
                ) : laneOrders.map((o) => (
                  <OrderCard
                    key={o._id}
                    order={o}
                    canAdvance={!!canAdvance}
                    onAdvance={advance}
                    canCancel={user.role === 'customer' || user.role === 'admin'}
                    onCancelAsk={setCancelTarget}
                  />
                ))}
              </section>
            );
          })}
        </div>
      </div>
      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancel this order?">
        {cancelTarget && (
          <>
            <p><strong>{cancelTarget.qty} × {cancelTarget.box?.name}</strong> — {inr(cancelTarget.total)}. Cancelling returns the box to stock so someone else can claim it.</p>
            <HoldButton className="btn-red btn-block" onConfirm={() => cancel(cancelTarget)} ariaLabel="Hold to confirm cancelling this order">Hold to cancel the order</HoldButton>
            <p style={{ marginTop: 12 }}><button type="button" className="btn" onClick={() => setCancelTarget(null)}>Keep the order</button></p>
          </>
        )}
      </Modal>
    </div>
  );
}
