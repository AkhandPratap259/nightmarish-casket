import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, DEMO, DEMO_PASSWORD, TERRAINS } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Auth({ mode }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'member', city: '',
    skillLevel: 'Beginner', favouriteTerrains: TERRAINS[0], comfortKm: 12
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const d = mode === 'login'
        ? await authApi.login(form.email, form.password)
        : await authApi.register(form.name, form.email, form.password, {
          role: form.role, city: form.city, skillLevel: form.skillLevel,
          favouriteTerrains: form.favouriteTerrains.split(',').map((s) => s.trim()).filter(Boolean),
          comfortKm: Number(form.comfortKm)
        });
      login(d.token, d.user);
      navigate('/hikes');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function demoLogin(email) {
    setError(''); setBusy(true);
    try {
      const d = await authApi.login(email, DEMO_PASSWORD);
      login(d.token, d.user);
      navigate('/hikes');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main id="main" className="wrap page auth-page" tabIndex={-1}>
      <p className="eyebrow">Waymark trailhead</p>
      <h1>{mode === 'login' ? 'Sign in' : 'Join the trail'}</h1>
      <form onSubmit={submit} className="form-card auth-form">
        {mode === 'register' && (
          <>
            <label>Name<input required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label>I am a
              <select value={form.role} onChange={set('role')}>
                <option value="member">Hiker (book spots)</option>
                <option value="host">Guide (lead hikes)</option>
              </select>
            </label>
            <label>City<input value={form.city} onChange={set('city')} placeholder="Unnao" /></label>
            <label>Skill level
              <select value={form.skillLevel} onChange={set('skillLevel')}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </label>
            <label>Favourite terrains (comma separated)<input value={form.favouriteTerrains} onChange={set('favouriteTerrains')} /></label>
            <label>Comfort distance (km)<input type="number" min="1" max="60" value={form.comfortKm} onChange={set('comfortKm')} /></label>
          </>
        )}
        <label>Email<input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <p className="muted">
          {mode === 'login'
            ? <>New here? <Link to="/register">Join the trail</Link></>
            : <>Already registered? <Link to="/login">Sign in</Link></>}
        </p>
      </form>
      <section className="form-card" aria-label="Demo accounts">
        <h2>Demo accounts</h2>
        <p className="muted">One tap, password <code>{DEMO_PASSWORD}</code>:</p>
        <div className="demo-row">
          {DEMO.map((d) => (
            <button key={d.email} type="button" className="btn btn-ghost btn-small" disabled={busy} onClick={() => demoLogin(d.email)}>{d.label}</button>
          ))}
        </div>
      </section>
    </main>
  );
}
