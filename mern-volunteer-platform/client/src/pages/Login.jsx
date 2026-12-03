import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email.trim(), password);
      navigate('/my-shifts');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(role) {
    if (role === 'volunteer') {
      setEmail('demo@kindred.example');
      setPassword('Kindred123!');
    } else {
      setEmail('organiser@kindred.example');
      setPassword('Kindred123!');
    }
    setError('');
  }

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="login-title">
        <div className="panel narrow">
          <p className="eyebrow">Welcome back</p>
          <h1 id="login-title" style={{ fontSize: '2.2rem' }}>Sign in</h1>
          {error && <div className="alert error" role="alert">{error}</div>}
          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input id="login-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button className="btn block" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <div className="demo-box">
            <strong>Try a demo account</strong>
            <p style={{ margin: '6px 0 10px' }}>The sample data ships with two demo accounts (password <code>Kindred123!</code>):</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn ghost small" type="button" onClick={() => fillDemo('volunteer')}>Volunteer — Arjun</button>
              <button className="btn ghost small" type="button" onClick={() => fillDemo('organiser')}>Organiser — Meera</button>
            </div>
          </div>
          <p style={{ marginTop: 18, marginBottom: 0 }}>
            New here? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
