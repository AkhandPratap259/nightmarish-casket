import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { showToast } from '../components/Toast.jsx';
import { BLOOD_GROUPS } from '../data/content.js';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', bloodGroup: 'O+', city: '', phone: '', dateOfBirth: '', weightKg: '', haemoglobin: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function set(key, value) { setForm((f) => ({ ...f, [key]: value })); }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setBusy(true);
    try {
      await register({
        ...form,
        role: 'donor',
        weightKg: form.weightKg ? Number(form.weightKg) : undefined,
        haemoglobin: form.haemoglobin ? Number(form.haemoglobin) : undefined
      });
      showToast('Welcome to LifeDrop — check your eligibility on the dashboard.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  return (
    <section className="panel" style={{ maxWidth: 640, margin: '32px auto' }} aria-labelledby="register-title">
      <h1 id="register-title" style={{ fontSize: '2rem' }}>Join as a donor</h1>
      <p className="muted">Donors must be at least 18 years old and weigh at least 50 kg — the server checks both at registration.</p>
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field"><label htmlFor="name">Full name</label><input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} required /></div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required /></div>
          <div className="field"><label htmlFor="password">Password (8+ characters)</label><input id="password" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required /></div>
          <div className="field"><label htmlFor="bloodGroup">Blood group</label><select id="bloodGroup" value={form.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div className="field"><label htmlFor="city">City</label><input id="city" value={form.city} onChange={(e) => set('city', e.target.value)} required placeholder="e.g. Azamgarh" /></div>
          <div className="field"><label htmlFor="phone">Phone</label><input id="phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
          <div className="field"><label htmlFor="dob">Date of birth</label><input id="dob" type="date" value={form.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} required /></div>
          <div className="field"><label htmlFor="weight">Weight (kg)</label><input id="weight" type="number" min="0" value={form.weightKg} onChange={(e) => set('weightKg', e.target.value)} required /></div>
          <div className="field"><label htmlFor="hb">Haemoglobin (g/dL, if known)</label><input id="hb" type="number" step="0.1" min="0" value={form.haemoglobin} onChange={(e) => set('haemoglobin', e.target.value)} /></div>
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create donor account'}</button>
      </form>
    </section>
  );
}
