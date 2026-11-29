import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import EligibilityRing from '../components/EligibilityRing.jsx';
import HoldToConfirm from '../components/HoldToConfirm.jsx';
import Modal from '../components/Modal.jsx';
import { showToast } from '../components/Toast.jsx';

export default function DonorDashboard() {
  const { user } = useAuth();
  const [eligibility, setEligibility] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  async function load() {
    try {
      const [elig, appts, ov] = await Promise.all([
        api('/donors/me/eligibility'),
        api('/appointments'),
        api('/analytics/overview')
      ]);
      setEligibility(elig);
      setAppointments(appts.items || []);
      setOverview(ov);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  if (!user) {
    return (
      <section className="panel" style={{ marginTop: 32 }}>
        <h1>Your donor dashboard</h1>
        <p>Sign in to see your eligibility, appointments and donation history.</p>
        <Link className="btn btn-primary" to="/login">Sign in</Link>
      </section>
    );
  }

  const maxDonations = Math.max(1, ...(overview?.donationsPerMonth || []).map((m) => m.donations));

  return (
    <>
      <h1 style={{ marginTop: 28 }}>Hello, {user.name.split(' ')[0]}</h1>
      <p className="muted">Blood group <strong>{user.bloodGroup || 'not set'}</strong> · {user.city || 'City not set'} · {user.role}</p>
      {error && <p className="error-text" role="alert">{error}</p>}

      <div className="bento">
        <section className="panel span-3" aria-labelledby="elig-title">
          <h2 id="elig-title" style={{ fontSize: '1.4rem' }}>Your eligibility</h2>
          {eligibility ? <EligibilityRing eligibility={eligibility} /> : <p className="muted">Loading eligibility…</p>}
          {eligibility?.canGiveTo?.length > 0 && (
            <p className="muted" style={{ marginTop: 12 }}>Your blood can go to: <strong>{eligibility.canGiveTo.join(', ')}</strong></p>
          )}
        </section>
        <section className="panel span-3" aria-labelledby="trend-title">
          <h2 id="trend-title" style={{ fontSize: '1.4rem' }}>Donations — last 6 months</h2>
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
          {overview && <p className="muted">Fulfilment rate: <strong>{overview.fulfilmentRate}%</strong> · Open critical requests: <strong>{overview.openCritical}</strong></p>}
        </section>
      </div>

      <section aria-labelledby="journey-title">
        <h2 id="journey-title">Your donor journey</h2>
        <div className="timeline">
          <div className="timeline-step"><h3>Register &amp; check eligibility</h3><p>Age, weight, haemoglobin and the 56-day gap are verified on the server.</p></div>
          <div className="timeline-step"><h3>Book a camp or appointment</h3><p>Pick a slot near you, then confirm it with a deliberate press-and-hold.</p></div>
          <div className="timeline-step"><h3>Donate</h3><p>Your donation is recorded, your last-donation date is stamped, and a unit enters inventory with a 42-day shelf life.</p></div>
          <div className="timeline-step"><h3>Recover &amp; return</h3><p>After 56 days you become eligible again — LifeDrop shows the exact date.</p></div>
        </div>
      </section>

      <section aria-labelledby="appts-title">
        <h2 id="appts-title">My appointments</h2>
        {appointments.length === 0 ? (
          <p className="muted">No appointments yet. <Link to="/camps">Find a camp near you</Link>.</p>
        ) : (
          <div className="card-grid">
            {appointments.map((a) => (
              <article className="panel" key={a._id}>
                <h3 style={{ fontSize: '1.2rem' }}>{a.camp?.name || a.bankName}</h3>
                <p>{new Date(a.date).toLocaleDateString('en-GB')} · {a.slot}</p>
                <p><span className={`badge badge-${a.status === 'completed' ? 'fulfilled' : a.status === 'cancelled' ? 'cancelled' : 'open'}`}>{a.status}</span></p>
                {a.status === 'booked' && (
                  <HoldToConfirm label="Hold to confirm appointment" onConfirm={async () => {
                    await api(`/appointments/${a._id}/confirm`, { method: 'POST' });
                    showToast('Appointment confirmed.');
                    load();
                  }} />
                )}
                {['booked', 'confirmed'].includes(a.status) && (
                  <button className="btn btn-ghost btn-sm" type="button" style={{ marginTop: 10 }} onClick={() => setCancelTarget(a)}>Cancel</button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {eligibility?.donationHistory?.length > 0 && (
        <section aria-labelledby="history-title">
          <h2 id="history-title">Donation history</h2>
          <ul>
            {eligibility.donationHistory.map((h) => (
              <li key={h._id}>{new Date(h.date).toLocaleDateString('en-GB')} — {h.camp?.name || h.bankName} ({h.slot})</li>
            ))}
          </ul>
        </section>
      )}

      {cancelTarget && (
        <Modal title="Cancel this appointment?" onClose={() => setCancelTarget(null)}>
          <p>{cancelTarget.camp?.name || cancelTarget.bankName} — {new Date(cancelTarget.date).toLocaleDateString('en-GB')}, {cancelTarget.slot}.</p>
          <button className="btn btn-danger" type="button" onClick={async () => {
            await api(`/appointments/${cancelTarget._id}/cancel`, { method: 'POST' });
            showToast('Appointment cancelled.');
            setCancelTarget(null);
            load();
          }}>Yes, cancel it</button>
        </Modal>
      )}
    </>
  );
}
