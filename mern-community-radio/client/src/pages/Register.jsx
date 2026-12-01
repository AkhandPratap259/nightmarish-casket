import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'listener' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await register(form.name, form.email, form.password, form.role);
      navigate('/');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="page page-in auth-page">
      <div className="auth-card">
        <p className="kicker">JOIN THE AIR</p>
        <h1>Create an account</h1>
        <p className="page-lede">Listeners request and vote. Presenters host shows. Managers launch stations.</p>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="reg-name">Your name</label>
            <input id="reg-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input id="reg-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="reg-password">Password (8+ characters)</label>
            <input id="reg-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} autoComplete="new-password" />
          </div>
          <div className="field">
            <label htmlFor="reg-role">I am joining as</label>
            <select id="reg-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="listener">Listener — request and vote for songs</option>
              <option value="presenter">Presenter — host shows</option>
            </select>
          </div>
          <button className="btn btn-solid btn-block" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
        </form>
        <p className="auth-switch">Already on air? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
