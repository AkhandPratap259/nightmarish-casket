import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { boxesApi, fmtDate, inr, ordersApi } from '../api.js';
import { useAuth } from '../App.jsx';
import FreshnessGauge from '../components/FreshnessGauge.jsx';
import HoldButton from '../components/HoldButton.jsx';
import Modal from '../components/Modal.jsx';

export default function BoxDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [box, setBox] = useState(null);
  const [qty, setQty] = useState(1);
  const [address, setAddress] = useState('');
  const [deliveryDay, setDeliveryDay] = useState('Saturday');
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    boxesApi.get(id).then((b) => { if (alive) setBox(b); }).catch((err) => { if (alive) setError(err.message); });
    return () => { alive = false; };
  }, [id]);
  if (error && !box) return (<div className="page"><div className="wrap"><p className="error-box" role="alert">{error}</p><p><Link className="btn" to="/market">Back to the market</Link></p></div></div>);
  if (!box) return (<div className="page"><div className="wrap"><p className="loading-state">Loading the box…</p></div></div>);
  const soldOut = box.stock <= 0;
  const maxQty = Math.min(box.stock, 5);
  const placeOrder = async () => {
    setError('');
    try {
      const order = await ordersApi.create({ box: box._id, qty, address, deliveryDay });
      setDone(order);
      setConfirmOpen(false);
      setBox({ ...box, stock: box.stock - qty });
    } catch (err) { setError(err.message); setConfirmOpen(false); }
  };
  const saving = box.marketPrice - box.price;
  return (
    <div className="page">
      <div className="wrap detail-grid">
        <div>
          <p><Link className="back-link" to="/market">← Back to the market</Link></p>
          <span className="eyebrow">{box.farm?.name} · {box.farm?.area} · {box.farm?.distanceKm} km away</span>
          <h1>{box.name}</h1>
          <p className="page-sub">{box.description}</p>
          <p className="detail-meta">Harvested {fmtDate(box.harvestDate)} · Week of {fmtDate(box.week)} · Serves {box.serves}</p>
          <h2>What&rsquo;s inside</h2>
          <ul className="items-list">
            {box.items.map((it) => (
              <li key={it.name}>
                <span>{it.name}{it.qty ? ` — ${it.qty}` : ''}</span>
                <span className={it.inSeason ? 'tag-season' : 'tag-offseason'}>{it.inSeason ? 'In season' : 'Out of season'}</span>
              </li>
            ))}
          </ul>
          <div className="price-compare" aria-label="Price against the local market">
            <h2>Against the mandi</h2>
            <div className="compare-row"><span>HarvestHub</span><span className="compare-bar"><span style={{ width: `${Math.min(100, (box.price / box.marketPrice) * 100)}%` }} /></span><strong>{inr(box.price)}</strong></div>
            <div className="compare-row"><span>Local market</span><span className="compare-bar compare-bar-market"><span style={{ width: '100%' }} /></span><strong>{inr(box.marketPrice)}</strong></div>
            <p>{saving > 0 ? `You save ${inr(saving)} on this box — ${Math.round((saving / box.marketPrice) * 100)}% under the market rate.` : 'Priced at the market rate this week.'}</p>
          </div>
        </div>
        <aside className="detail-side">
          <div className="box-card">
            <FreshnessGauge freshness={box.freshness} />
            <p className="box-price big"><strong>{inr(box.price)}</strong> <s>{inr(box.marketPrice)}</s></p>
            <p className="box-stock">{soldOut ? 'Sold out this week' : `${box.stock} left this week`}</p>
            {done ? (
              <div className="success-box" role="status">
                <p><strong>Claimed!</strong> {done.qty} × {box.name} for {inr(done.total)}.</p>
                <p>It is on the pipeline — watch it move on <Link to="/orders">your orders</Link>.</p>
              </div>
            ) : !user ? (
              <p><Link className="btn btn-red btn-block" to="/login">Sign in to claim this box</Link></p>
            ) : soldOut ? (
              <p className="empty-state">This box is gone for the week. Check the market for the next harvest.</p>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="o-qty">Quantity (max {maxQty})</label>
                  <input id="o-qty" type="number" min="1" max={maxQty} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(maxQty, Number(e.target.value) || 1)))} />
                </div>
                <div className="field">
                  <label htmlFor="o-address">Delivery address</label>
                  <input id="o-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, street, town" />
                </div>
                <div className="field">
                  <label htmlFor="o-day">Delivery day</label>
                  <select id="o-day" value={deliveryDay} onChange={(e) => setDeliveryDay(e.target.value)}>
                    <option>Wednesday</option><option>Saturday</option><option>Sunday</option>
                  </select>
                </div>
                <p className="order-total">Total: <strong>{inr(box.price * qty)}</strong></p>
                {error && <p className="error-box" role="alert">{error}</p>}
                <button type="button" className="btn btn-red btn-block" onClick={() => setConfirmOpen(true)}>Claim {qty > 1 ? `${qty} boxes` : 'this box'}</button>
                <p className="drop-hint">Claiming holds the box for you. Hold the button on the next step to confirm — a tap alone never orders.</p>
              </>
            )}
          </div>
        </aside>
      </div>
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Hold to claim this box">
        <p>Press and hold the button for about a second to confirm. Releasing early cancels — nothing is ordered.</p>
        <p><strong>{qty} × {box.name}</strong> — {inr(box.price * qty)} · {deliveryDay} delivery{address ? ` to ${address}` : ''}.</p>
        <HoldButton className="btn-red btn-block" onConfirm={placeOrder} ariaLabel={`Hold to confirm ordering ${qty} ${box.name}`}>Hold to confirm — {inr(box.price * qty)}</HoldButton>
        <p style={{ marginTop: 12 }}><button type="button" className="btn" onClick={() => setConfirmOpen(false)}>Not yet</button></p>
      </Modal>
    </div>
  );
}
