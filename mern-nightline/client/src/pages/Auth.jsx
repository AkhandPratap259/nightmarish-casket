import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, BERTH_TYPES, DEMO, DEMO_PASSWORD, WINDOWS } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Auth({ mode }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'member', city: '',
    preferredBerth: 'Lower', preferredWindow: 'evening', comfortMinutes: 720
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function finish(promise) {
    setBusy(true); setError('');
    try {
      const d = await promise;
      login(d.token, d.user);
      navigate('/departures');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const submit = (e) => {
    e.preventDefault();
    if (isRegister) {
      const { name, email, password, ...extra } = form;
      finish(authApi.register(name, email, password, { ...extra, comfortMinutes: Number(extra.comfortMinutes) }));
    } else {
      finish(authApi.login(form.email, form.password));
    }
  };

  return (
    <main id="main" className="wrap page narrow" tabIndex={-1}>
      <p className="kicker mono">{isRegister ? 'NEW PASSENGER MANIFEST' : 'RETURNING PASSENGER'}</p>
      <h1>{isRegister ? 'Join Nightline' : 'Sign in'}</h1>
      <p className="lede">
        {isRegister
          ? 'Tell us your berth, your departure window and your comfort length — the Berth Fit Score does the rest, in the open.'
          : 'Your berth preferences are waiting on the board.'}
      </p>
      {error && <p className="error-box" role="alert">{error}</p>}
      <form className="stack-form paper" onSubmit={submit}>
        {isRegister && (
          <label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></label>
        )}
        <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></label>
        <label>Password<input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete={isRegister ? 'new-password' : 'current-password'} /></label>
        {isRegister && (
          <>
            <label>I am joining as
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="member">Member — I book berths</option>
                <option value="conductor">Conductor — I run departures</option>
              </select>
            </label>
            <label>Home city<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
            <label>Preferred berth
              <select value={form.preferredBerth} onChange={(e) => setForm({ ...form, preferredBerth: e.target.value })}>
                {BERTH_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <label>Preferred departure window
              <select value={form.preferredWindow} onChange={(e) => setForm({ ...form, preferredWindow: e.target.value })}>
                {WINDOWS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
              </select>
            </label>
            <label>Journey comfort (minutes)
              <input type="number" min="60" max="2400" value={form.comfortMinutes}
                onChange={(e) => setForm({ ...form, comfortMinutes: e.target.value })} />
            </label>
          </>
        )}
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Checking the manifest…' : isRegister ? 'Create account' : 'Sign in'}
        </button>
      </form>
      {!isRegister && (
        <section className="demo-box paper" aria-label="Demo logins">
          <h2>Demo logins</h2>
          <p className="muted">Seeded demo accounts, password <span className="mono">{DEMO_PASSWORD}</span>:</p>
          <div className="demo-buttons">
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="btn btn-ghost" disabled={busy}
                onClick={() => finish(authApi.login(d.email, DEMO_PASSWORD))}>
                {d.label}
              </button>
            ))}
          </div>
        </section>
      )}
      <p className="muted">
        {isRegister
          ? <>Already on the manifest? <Link to="/login">Sign in</Link></>
          : <>New to Nightline? <Link to="/register">Join Nightline</Link></>}
      </p>
    </main>
  );
}
