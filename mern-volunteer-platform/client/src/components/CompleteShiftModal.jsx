import React, { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { shiftsApi } from '../api';

// Organiser completes a shift: tick who turned up, and verified hours
// are credited for exactly those volunteers.
export default function CompleteShiftModal({ shift, onClose, onDone }) {
  const [detail, setDetail] = useState(null);
  const [attended, setAttended] = useState(new Set());
  const [noShow, setNoShow] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    shiftsApi.get(shift._id)
      .then((d) => {
        setDetail(d);
        setAttended(new Set(d.signups.filter((s) => s.status === 'confirmed').map((s) => s.volunteer._id)));
      })
      .catch((e) => setError(e.message));
  }, [shift._id]);

  function toggle(setFn, otherFn, id) {
    setFn((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    otherFn((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await shiftsApi.complete(shift._id, {
        attended: [...attended],
        noShow: [...noShow]
      });
      onDone(`Shift completed — ${res.attended} volunteer${res.attended === 1 ? '' : 's'} credited ${res.hoursEach} verified hour${res.hoursEach === 1 ? '' : 's'} each.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const confirmed = detail?.signups.filter((s) => s.status === 'confirmed') || [];
  const hours = detail ? Math.max(0, (new Date(detail.endsAt) - new Date(detail.startsAt)) / 3600000) : 0;

  return (
    <Modal title="Mark attendance" onClose={onClose}>
      <p className="muted small">
        {new Date(shift.startsAt).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
        {' '}· {hours} hours · each attended volunteer is credited {hours} verified hour{hours === 1 ? '' : 's'}.
      </p>
      {error && <div className="alert error" role="alert">{error}</div>}
      {!detail ? (
        <p role="status">Loading sign-ups…</p>
      ) : confirmed.length === 0 ? (
        <>
          <p>No confirmed volunteers on this shift. Completing it will close it with no hours credited.</p>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn" type="button" disabled={busy} onClick={submit}>{busy ? 'Saving…' : 'Complete shift'}</button>
            <button className="btn ghost" type="button" onClick={onClose}>Not yet</button>
          </div>
        </>
      ) : (
        <form onSubmit={submit}>
          {confirmed.map((s) => (
            <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <span style={{ flex: 1 }}><strong>{s.volunteer.name}</strong><br /><span className="small muted">{(s.volunteer.skills || []).join(', ') || 'No skills listed'}</span></span>
              <button
                type="button"
                className="chip"
                aria-pressed={attended.has(s.volunteer._id)}
                onClick={() => toggle(setAttended, setNoShow, s.volunteer._id)}
              >
                Attended
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={noShow.has(s.volunteer._id)}
                onClick={() => toggle(setNoShow, setAttended, s.volunteer._id)}
              >
                No-show
              </button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Complete shift'}</button>
            <button className="btn ghost" type="button" onClick={onClose}>Not yet</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
