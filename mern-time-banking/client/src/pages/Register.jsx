import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [skill, setSkill] = useState('Gardening');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(name, email, password, { neighbourhood, skills: [skill] });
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
          <h1>Join the hive</h1>
          <p className="lede">One account, 3 welcome credits, and a neighbourhood full of skills.</p>
          <form onSubmit={submit}>
            {error && <p className="banner banner-error" role="alert">{error}</p>}
            <div className="field">
              <label htmlFor="reg-name">Your name</label>
              <input id="reg-name" className="input" required autoComplete="name"
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="reg-email">Email</label>
              <input id="reg-email" className="input" type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <input id="reg-password" className="input" type="password" required minLength={8} autoComplete="new-password"
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <span className="hint">At least 8 characters.</span>
            </div>
            <div className="field">
              <label htmlFor="reg-nb">Neighbourhood (optional)</label>
              <input id="reg-nb" className="input" value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="reg-skill">One skill you can offer to start</label>
              <select id="reg-skill" className="input" value={skill} onChange={(e) => setSkill(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? 'Creating your account…' : 'Create account — start with 3 credits'}
            </button>
          </form>
          <p style={{ marginTop: 16 }}>Already a member? <Link to="/login">Sign in</Link></p>
        </div>
        <aside className="auth-side">
          <h2>What you get on day one</h2>
          <p><b>3 welcome credits</b> — enough for a first hour of help, free.</p>
          <p><b>A ledger from the start</b> — every credit you earn, spend or hold is recorded with its running balance.</p>
          <p><b>Escrow on every exchange</b> — credits are held when you confirm and only move when the help is done.</p>
        </aside>
      </div>
    </div>
  );
}
