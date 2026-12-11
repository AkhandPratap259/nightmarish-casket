import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, DEMO, DEMO_PASSWORD } from '../api.js';
import { useAuth } from '../App.jsx';

const THEMES = ['Heritage', 'Railway stations', 'Rivers', 'Street food', 'Botanical', 'Bridges', 'Night markets', 'Festivals'];

export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member', city: '', region: 'North', interests: [], languages: 'English, Hindi' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleInterest = (t) => setForm((f) => ({ ...f, interests: f.interests.includes(t) ? f.interests.filter((x) => x !== t) : [...f.interests, t] }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const d = isRegister
        ? await authApi.register(form.name, form.email, form.password, {
            role: form.role, city: form.city, region: form.region,
            interests: form.interests,
            languages: form.languages.split(',').map((s) => s.trim()).filter(Boolean)
          })
        : await authApi.login(form.email, form.password);
      login(d.token, d.user);
      navigate('/exchanges');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function demo(email) {
    setBusy(true); setError('');
    try {
      const d = await authApi.login(email, DEMO_PASSWORD);
      login(d.token, d.user);
      navigate('/exchanges');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main id="main" className="wrap page auth-page" tabIndex={-1}>
      <p className="kicker">{isRegister ? 'Join the club' : 'Welcome back'}</p>
      <h1>{isRegister ? 'Create your account' : 'Sign in'}</h1>
      {error && <p className="alert" role="alert">{error}</p>}
      <form className="form paper-card" onSubmit={submit}>
        {isRegister && <label>Name<input required value={form.name} onChange={set('name')} autoComplete="name" /></label>}
        <label>Email<input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input required type="password" minLength="8" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} /></label>
        {isRegister && (
          <>
            <div className="form-row">
              <label>Role
                <select value={form.role} onChange={set('role')}>
                  <option value="member">Member — claim slots, send cards</option>
                  <option value="host">Host — open exchanges</option>
                </select>
              </label>
              <label>City<input value={form.city} onChange={set('city')} /></label>
              <label>Region
                <select value={form.region} onChange={set('region')}>
                  {['North', 'South', 'East', 'West', 'Central'].map((r) => <option key={r}>{r}</option>)}
                </select>
              </label>
            </div>
            <label>Languages (comma separated)<input value={form.languages} onChange={set('languages')} /></label>
            <fieldset className="interest-field">
              <legend>Interests — these feed your match score</legend>
              <div className="chip-row">
                {THEMES.map((t) => (
                  <button key={t} type="button" className={`chip ${form.interests.includes(t) ? 'on' : ''}`} aria-pressed={form.interests.includes(t)} onClick={() => toggleInterest(t)}>{t}</button>
                ))}
              </div>
            </fieldset>
          </>
        )}
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Posting…' : isRegister ? 'Create account' : 'Sign in'}</button>
      </form>
      <section className="paper-card demo-box" aria-label="Demo accounts">
        <h2>Demo accounts</h2>
        <p className="muted">One click, password <code>{DEMO_PASSWORD}</code> for all three.</p>
        <div className="chip-row">
          {DEMO.map((d) => (
            <button key={d.email} type="button" className="btn btn-ghost btn-small" disabled={busy} onClick={() => demo(d.email)}>{d.label}</button>
          ))}
        </div>
      </section>
      <p className="muted">
        {isRegister ? <>Already a member? <Link to="/login">Sign in</Link></> : <>New here? <Link to="/register">Join the club</Link></>}
      </p>
    </main>
  );
}
