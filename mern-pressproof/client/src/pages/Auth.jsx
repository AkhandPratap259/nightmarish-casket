import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, setToken } from '../api';

const DEMOS = [
  { label: 'Editor — Mara Voss', email: 'editor@pressproof.example' },
  { label: 'Reporter — Dev Anand', email: 'reporter@pressproof.example' },
  { label: 'Reader — Rita Sen', email: 'reader@pressproof.example' }
];

export default function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('reader');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = mode === 'login'
        ? await authApi.login(email, password)
        : await authApi.register(name, email, password, { role });
      setToken(data.token);
      onAuth(data.user);
      navigate(data.user.role === 'reader' ? '/' : '/desk');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin(demoEmail) {
    setError('');
    setBusy(true);
    try {
      const data = await authApi.login(demoEmail, 'Pressproof123!');
      setToken(data.token);
      onAuth(data.user);
      navigate(data.user.role === 'reader' ? '/' : '/desk');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-narrow auth-page">
      <h1 className="page-title">{mode === 'login' ? 'SIGN IN TO THE DESK' : 'JOIN THE NEWSROOM'}</h1>
      <p className="page-sub">Readers tip stories and follow topics. Reporters verify. Editors publish. New accounts start as readers; the desk promotes reporters.</p>
      <div className="auth-tabs" role="tablist" aria-label="Sign in or register">
        <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'chip chip-on' : 'chip'} onClick={() => setMode('login')}>Sign in</button>
        <button role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'chip chip-on' : 'chip'} onClick={() => setMode('register')}>Register</button>
      </div>
      <form className="ev-form auth-form" onSubmit={submit}>
        {mode === 'register' && (
          <label>Your name
            <input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
          </label>
        )}
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} />
        </label>
        {mode === 'register' && (
          <label>Start as
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="reader">Reader — tip stories, follow topics</option>
              <option value="reporter">Reporter — verify stories, file evidence</option>
            </select>
          </label>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-red" type="submit" disabled={busy}>{busy ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>

      <section className="demo-box" aria-label="Demo accounts">
        <h2>TRY IT WITHOUT AN ACCOUNT</h2>
        <p>Demo password for all three: <code>Pressproof123!</code></p>
        <div className="demo-list">
          {DEMOS.map((d) => (
            <button key={d.email} className="btn btn-ink btn-small" onClick={() => demoLogin(d.email)} disabled={busy}>
              {d.label}
            </button>
          ))}
        </div>
      </section>
      <p className="desk-link"><Link to="/">← Back to the front page</Link></p>
    </div>
  );
}
