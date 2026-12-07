import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bookingsApi, fmtDate, fmtHour } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';

export default function Bookings() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [cancelId, setCancelId] = useState(null);
  useEffect(() => { if (ready && !user) navigate('/login'); }, [ready, user, navigate]);
  useEffect(() => {
    if (user) bookingsApi.list(user.role === 'player' ? 'mine' : '').then(setBookings).catch(() => setError('Bookings could not be loaded.'));
  }, [user]);
  const cancel = async () => {
    setError(''); setOk('');
    try {
      await bookingsApi.cancel(cancelId);
      setOk('Booking cancelled — the slot is free again.');
      setCancelId(null);
      setBookings(await bookingsApi.list(user.role === 'player' ? 'mine' : ''));
    } catch (err) { setError(err.message); }
  };
  if (!user) return null;
  const target = bookings.find((b) => b._id === cancelId);
  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 40 }}>
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900 }}>{user.role === 'player' ? 'My bookings' : 'All bookings'}</h1>
        <p style={{ maxWidth: 640 }}>Every confirmed hour, with its price. Cancelling frees the slot at once — someone else can claim it the same minute.</p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {ok && <p className="ok-box" role="status">{ok}</p>}
        {bookings.length ? (
          <table className="table">
            <thead><tr><th>Court</th><th>Date</th><th>Hour</th><th>Players</th><th>Price</th><th>Status</th><th>Booked by</th><th /></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td><Link to={`/courts/${b.court?._id}`}>{b.court?.name}</Link></td>
                  <td>{fmtDate(b.date)}</td>
                  <td>{fmtHour(b.startHour)}</td>
                  <td>{b.players}</td>
                  <td>₹{b.price}</td>
                  <td><span className="tag">{b.status}</span></td>
                  <td>{b.user?.name}</td>
                  <td>{b.status === 'confirmed' && <button type="button" className="btn btn-sm btn-ghost" onClick={() => setCancelId(b._id)}>Cancel</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty"><h3>No bookings yet</h3><p>Pick a court and an hour — it takes a minute.</p><Link className="btn btn-red" to="/courts">Browse courts</Link></div>
        )}
      </div>
      <Modal open={!!cancelId} onClose={() => setCancelId(null)} title="Cancel this booking?">
        {target && <p><strong>{target.court?.name}</strong> on {fmtDate(target.date)} at {fmtHour(target.startHour)}. The hour goes back on the board immediately.</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-red" onClick={cancel}>Yes, cancel it</button>
          <button type="button" className="btn btn-ghost" onClick={() => setCancelId(null)}>Keep it</button>
        </div>
      </Modal>
    </div>
  );
}
