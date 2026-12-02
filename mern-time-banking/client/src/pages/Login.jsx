import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('demo@hourhive.example');
  const [password, setPassword] = useState('HourHive123!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap page">
      <div className="auth-shell">
        <div className="card auth-card">
          <h1>Welcome back to the hive</h1>
          <p className="lede">Sign in to book help, answer requests and watch your credits move.</p>
          <form onSubmit={submit}>
            {error && <p className="banner banner-error" role="alert">{error}</p>}
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input id="login-email" className="input" type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input id="login-password" className="input" type="password" required autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <p style={{ marginTop: 16 }}>New to HourHive? <Link to="/register">Create an account</Link> — you start with 3 welcome credits.</p>
        </div>
        <aside className="auth-side">
          <h2>Try it in one click</h2>
          <p>The demo account is pre-filled on the left. Sign in and you will see Riya&rsquo;s real balance, her held credits and her ledger — then book an offer and watch the escrow work.</p>
          <div className="demo-box">
            <b>Demo member</b><br />
            Email: <code>demo@hourhive.example</code><br />
            Password: <code>HourHive123!</code>
          </div>
          <div className="demo-box">
            <b>Demo coordinator</b><br />
            Email: <code>coordinator@hourhive.example</code><br />
            Password: <code>HourHive123!</code>
          </div>
        </aside>
      </div>
    </div>
  );
}
