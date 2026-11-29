import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { showToast } from '../components/Toast.jsx';
import { SAMPLE_NOTE } from '../data/content.js';

export default function Camps() {
  const { user } = useAuth();
  const [camps, setCamps] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    try {
      const data = await api('/appointments/camps/list');
      setCamps(data.items || []);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  async function join(camp) {
    try {
      await api(`/appointments/camps/${camp._id}/join`, { method: 'POST' });
      showToast(`Booked — see you at ${camp.name}. Confirm it on your dashboard.`);
      load();
    } catch (e) { setError(e.message); }
  }

  return (
    <>
      <h1 style={{ marginTop: 28 }}>Donation camps</h1>
      <p className="muted">Book a slot at a camp near you. Eligibility (56-day rule, age, weight) is checked when you join. <span className="sample-note">{SAMPLE_NOTE}</span></p>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="card-grid">
        {camps.map((c) => {
          const left = c.totalSlots - c.bookedSlots;
          return (
            <article className="panel" key={c._id}>
              <h2 style={{ fontSize: '1.3rem' }}>{c.name}</h2>
              <p>{c.city} · {c.address}</p>
              <p>{new Date(c.date).toLocaleDateString('en-GB')} · {c.startTime} – {c.endTime}</p>
              <p>Organiser: {c.organizer}</p>
              <p><strong>{left} of {c.totalSlots} slots left</strong></p>
              <div className="bar-track" aria-hidden="true">
                <div className="bar-fill" style={{ width: `${(c.bookedSlots / c.totalSlots) * 100}%`, background: '#12a594' }} />
              </div>
              <button className="btn btn-primary btn-sm" type="button" style={{ marginTop: 14 }}
                disabled={!user || left <= 0} onClick={() => join(c)}>
                {user ? (left <= 0 ? 'Camp full' : 'Book a slot') : 'Sign in to book'}
              </button>
            </article>
          );
        })}
      </div>
      {camps.length === 0 && <p className="muted">No camps listed right now.</p>}
    </>
  );
}
