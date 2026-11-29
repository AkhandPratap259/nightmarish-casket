import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { showToast } from '../components/Toast.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('donor@lifedrop.example');
  const [password, setPassword] = useState('LifeDrop123!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!email.includes('@')) { setError('Enter a valid email address.'); return; }
    setBusy(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  return (
    <section className="panel" style={{ maxWidth: 520, margin: '32px auto' }} aria-labelledby="login-title">
      <h1 id="login-title" style={{ fontSize: '2rem' }}>Sign in</h1>
      <p className="muted">Demo accounts are pre-filled — donor, hospital and admin all use the password <code>LifeDrop123!</code>. Sample data.</p>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p style={{ marginTop: 16 }}>New here? <Link to="/register">Register as a donor</Link></p>
      <p className="muted">Try <code>hospital@lifedrop.example</code> or <code>admin@lifedrop.example</code> with the same password.</p>
    </section>
  );
}
