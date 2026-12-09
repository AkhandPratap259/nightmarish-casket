import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi, setToken, DEMO, DEMO_PASSWORD } from '../api.js';

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('camper');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const d = mode === 'login'
        ? await authApi.login(email, password)
        : await authApi.register(name, email, password, { role });
      setToken(d.token);
      onAuth(d.user);
      navigate(mode === 'login' ? '/sites' : '/sites');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function demoLogin(demo) {
    setError('');
    setBusy(true);
    try {
      const d = await authApi.login(demo.email, DEMO_PASSWORD);
      setToken(d.token);
      onAuth(d.user);
      navigate('/sites');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page wrap auth-page">
      <h1>{mode === 'login' ? 'Sign in' : 'Create an account'}</h1>
      <p className="lede">Campers book pitches, hosts list campsites, admins see everything.</p>
      <div className="auth-tabs" role="tablist" aria-label="Sign in or register">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => setMode('register')}>Register</button>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'register' && (
          <label>
            Full name
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength="8" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        {mode === 'register' && (
          <label>
            I am a
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="camper">Camper — I book pitches</option>
              <option value="host">Host — I list campsites</option>
            </select>
          </label>
        )}
        {error && <p className="error-text" role="alert">{error}</p>}
        <button type="submit" className="btn primary block" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create my account'}</button>
      </form>
      <div className="demo-box">
        <p className="panel-label">Try a demo account — password {DEMO_PASSWORD}</p>
        {DEMO.map((d) => (
          <button key={d.email} type="button" className="btn ghost demo-btn" onClick={() => demoLogin(d)} disabled={busy}>{d.label}</button>
        ))}
      </div>
      <p className="muted">New here? <Link to="/sites">Browse the campsites first</Link> — no account needed to look at the sky.</p>
    </div>
  );
}
