import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { courtsApi, bookingsApi, SPORTS, HOURS, fmtHour, fmtDate, sportLabel } from '../api.js';
import { useAuth } from '../App.jsx';
import Modal from '../components/Modal.jsx';
import MagneticButton from '../components/MagneticButton.jsx';

const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function Courts() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courts, setCourts] = useState([]);
  const [sport, setSport] = useState('');
  const [selected, setSelected] = useState(null);
  const [date, setDate] = useState(tomorrow());
  const [bookedHours, setBookedHours] = useState([]);
  const [hour, setHour] = useState(null);
  const [mine, setMine] = useState([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const [players, setPlayers] = useState(5);
  const [notes, setNotes] = useState('');
  const [leftW, setLeftW] = useState(300);
  const [rightW, setRightW] = useState(300);
  const dragRef = useRef(null);

  const loadCourts = useCallback(() => {
    courtsApi.list({ sport }).then((list) => {
      setCourts(list);
      setSelected((prev) => (prev ? list.find((c) => c._id === prev._id) || list[0] || null : list[0] || null));
    }).catch(() => setError('Courts could not be loaded.'));
  }, [sport]);
  useEffect(() => { loadCourts(); }, [loadCourts]);
  useEffect(() => {
    if (!selected || !date) return;
    courtsApi.slots(selected._id, date).then((s) => { setBookedHours(s.bookedHours); setHour(null); }).catch(() => setBookedHours([]));
  }, [selected, date]);
  useEffect(() => {
    if (selected) setPlayers((p) => Math.min(p, selected.capacity));
  }, [selected]);
  useEffect(() => {
    if (user) bookingsApi.list('mine').then(setMine).catch(() => {});
  }, [user]);

  const startResize = (which) => (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = which === 'left' ? leftW : rightW;
    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const next = Math.max(220, Math.min(440, startW + (which === 'left' ? dx : -dx)));
      if (which === 'left') setLeftW(next); else setRightW(next);
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const confirmBooking = async () => {
    setError(''); setOk('');
    try {
      const b = await bookingsApi.create({ court: selected._id, date, startHour: hour, players: Math.max(1, Math.min(players, selected.capacity)), notes });
      setOk(`Booked — ${selected.name} on ${fmtDate(b.date)} at ${fmtHour(b.startHour)} for ₹${b.price}.`);
      setBookOpen(false); setHour(null); setNotes('');
      const s = await courtsApi.slots(selected._id, date);
      setBookedHours(s.bookedHours);
      if (user) setMine(await bookingsApi.list('mine'));
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 28 }}>
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900 }}>The courts</h1>
        <p style={{ maxWidth: 640 }}>A sidebar workspace: pick a court on the left, check the hour grid in the middle, and your bookings sit on the right. Drag the black dividers to resize the panes.</p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {ok && <p className="ok-box" role="status">{ok}</p>}
      </div>
      <div className="wrap" style={{ paddingTop: 18, paddingBottom: 40 }}>
        <div className="workspace">
          <div className="pane pane-list" style={{ width: leftW }}>
            <div className="filters" role="group" aria-label="Filter by sport">
              <button type="button" className={`chip${sport === '' ? ' on' : ''}`} onClick={() => setSport('')}>All sports</button>
              {SPORTS.map((s) => (
                <button key={s.id} type="button" className={`chip${sport === s.id ? ' on' : ''}`} onClick={() => setSport(s.id)}>{s.short}</button>
              ))}
            </div>
            {courts.map((c) => (
              <button key={c._id} type="button" className={`court-item${selected?._id === c._id ? ' selected' : ''}`} onClick={() => setSelected(c)} aria-pressed={selected?._id === c._id}>
                <strong>{c.name}</strong>
                <span>{sportLabel(c.sport)} · ₹{c.pricePerHour}/hr · {c.venue}</span>
              </button>
            ))}
            {!courts.length && <p className="empty" style={{ margin: 16 }}>No courts match that filter.</p>}
          </div>
          <div className="pane-divider" role="separator" aria-label="Resize court list" onPointerDown={startResize('left')} ref={dragRef} />
          <div className="pane pane-detail">
            {selected ? (
              <>
                <span className="tag tag-red">{sportLabel(selected.sport)}</span>{' '}
                <span className="tag">{selected.indoor ? 'Indoor' : 'Outdoor'}</span>
                <h2 style={{ fontSize: 32, marginTop: 10 }}>{selected.name}</h2>
                <p className="meta">{selected.venue} · {selected.area} · {selected.surface}</p>
                <p>{selected.description}</p>
                <p className="price">₹{selected.pricePerHour}<small> / hour · up to {selected.capacity} players</small></p>
                <div className="date-row">
                  <label htmlFor="slot-date"><strong>Pick a date</strong></label>
                  <input id="slot-date" type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
                  <span className="drop-hint">{fmtDate(date)}</span>
                </div>
                <div className="slot-grid" role="group" aria-label="Bookable hours">
                  {HOURS.map((h) => {
                    const taken = bookedHours.includes(h);
                    return (
                      <button key={h} type="button" className={`slot${taken ? ' taken' : ''}${hour === h ? ' picked' : ''}`} disabled={taken} aria-pressed={hour === h} onClick={() => setHour(h)}>
                        {fmtHour(h)}{taken ? ' · taken' : ''}
                      </button>
                    );
                  })}
                </div>
                <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {user ? (
                    <MagneticButton className="btn-red" disabled={hour === null} onClick={() => setBookOpen(true)}>
                      {hour === null ? 'Pick an hour first' : `Book ${fmtHour(hour)} — ₹${selected.pricePerHour}`}
                    </MagneticButton>
                  ) : (
                    <Link className="btn btn-red" to="/login">Sign in to book</Link>
                  )}
                  <Link className="btn" to={`/courts/${selected._id}`}>Court page →</Link>
                </div>
              </>
            ) : (
              <div className="empty"><h3>No court selected</h3><p>Pick a court from the list on the left.</p></div>
            )}
          </div>
          <div className="pane-divider" role="separator" aria-label="Resize bookings pane" onPointerDown={startResize('right')} />
          <div className="pane pane-side" style={{ width: rightW }}>
            <h2 style={{ fontSize: 22 }}>Your bookings</h2>
            {!user && <p>Sign in to see your bookings here.</p>}
            {user && !mine.length && <p className="drop-hint">Nothing booked yet — pick a court and an hour.</p>}
            <ul className="feed">
              {mine.filter((b) => b.status === 'confirmed').slice(0, 6).map((b) => (
                <li key={b._id}><time>{fmtDate(b.date)}</time>{b.court?.name} · {fmtHour(b.startHour)} · ₹{b.price}</li>
              ))}
            </ul>
            {user && mine.length > 0 && <p style={{ marginTop: 12 }}><Link className="btn btn-sm" to="/bookings">All my bookings →</Link></p>}
            {selected && user && (
              <p style={{ marginTop: 18 }}>
                <Link className="btn btn-sm btn-yellow" to={`/games?court=${selected._id}`}>Start a game here →</Link>
              </p>
            )}
          </div>
        </div>
      </div>
      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title={`Book ${selected?.name || ''}`}>
        {selected && hour !== null && (
          <>
            <p><strong>{fmtDate(date)} at {fmtHour(hour)}</strong> · ₹{selected.pricePerHour} for the hour · {selected.venue}.</p>
            <p className="drop-hint">One slot, one winner: if someone else claims this hour first, the booking is refused with a clear message.</p>
            <div className="field">
              <label htmlFor="bk-players">How many players?</label>
              <input id="bk-players" type="number" min="1" max={selected.capacity} value={players} onChange={(e) => setPlayers(Number(e.target.value))} />
            </div>
            <div className="field">
              <label htmlFor="bk-notes">Notes (optional)</label>
              <input id="bk-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Friday night 5s" />
            </div>
            <div className="modal-actions">
              <MagneticButton className="btn-red" onClick={confirmBooking}>Confirm booking — ₹{selected.pricePerHour}</MagneticButton>
              <button type="button" className="btn btn-ghost" onClick={() => setBookOpen(false)}>Not yet</button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
