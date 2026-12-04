import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMOS = [
  { label: 'Musician', email: 'demo@gigdeck.example' },
  { label: 'Venue', email: 'venue@gigdeck.example' },
  { label: 'Fan', email: 'fan@gigdeck.example' },
  { label: 'Admin', email: 'admin@gigdeck.example' }
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === 'venue' ? '/venue-desk' : user.role === 'musician' ? '/browse' : user.role === 'admin' ? '/admin' : '/tonight');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(demoEmail) {
    setEmail(demoEmail);
    setPassword('GigDeck123!');
    setError('');
  }

  return (
    <div className="page">
      <div className="wrap" style={{ maxWidth: '560px' }}>
        <div className="page-head">
          <span className="kicker">Backstage pass</span>
          <h1>Sign in</h1>
          <p className="lede">Musicians, venues, fans and admins all sign in here.</p>
        </div>
        <div className="clay">
          {error && <p className="alert error" role="alert">{error}</p>}
          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn primary" disabled={busy} style={{ width: '100%' }}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <div style={{ marginTop: '20px' }}>
            <p style={{ fontWeight: 800, marginBottom: '8px' }}>Demo accounts — tap to fill in:</p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {DEMOS.map((d) => (
                <button key={d.label} type="button" className="btn small ghost" onClick={() => fillDemo(d.email)}>
                  {d.label}
                </button>
              ))}
            </div>
            <p className="hint" style={{ marginTop: '8px' }}>Password for every demo account is <code>GigDeck123!</code></p>
          </div>
          <p style={{ marginTop: '16px' }}>New here? <Link to="/register">Create an account</Link></p>
        </div>
      </div>
    </div>
  );
}
