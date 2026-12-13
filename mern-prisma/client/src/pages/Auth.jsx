import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, DEMO, DEMO_PASSWORD, TECHNIQUES } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Auth({ mode }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'member', city: '',
    skillLevel: 'Beginner', favouriteTechniques: TECHNIQUES[0], favouriteColours: 'teal, amber'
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
          favouriteTechniques: form.favouriteTechniques.split(',').map((s) => s.trim()).filter(Boolean),
          favouriteColours: form.favouriteColours.split(',').map((s) => s.trim()).filter(Boolean)
        });
      login(d.token, d.user);
      navigate('/sessions');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function demoLogin(email) {
    setError(''); setBusy(true);
    try {
      const d = await authApi.login(email, DEMO_PASSWORD);
      login(d.token, d.user);
      navigate('/sessions');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <main id="main" className="wrap page auth-page" tabIndex={-1}>
      <p className="eyebrow">Prisma studio</p>
      <h1>{mode === 'login' ? 'Sign in' : 'Join the studio'}</h1>
      <form onSubmit={submit} className="glass-card form-card auth-form">
        {mode === 'register' && (
          <>
            <label>Name<input required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label>I am a
              <select value={form.role} onChange={set('role')}>
                <option value="member">Member (book stations)</option>
                <option value="host">Instructor (run sessions)</option>
              </select>
            </label>
            <label>City<input value={form.city} onChange={set('city')} placeholder="Unnao" /></label>
            <label>Skill level
              <select value={form.skillLevel} onChange={set('skillLevel')}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </label>
            <label>Favourite techniques (comma separated)<input value={form.favouriteTechniques} onChange={set('favouriteTechniques')} /></label>
            <label>Favourite colours (comma separated)<input value={form.favouriteColours} onChange={set('favouriteColours')} /></label>
          </>
        )}
        <label>Email<input type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <p className="muted">
          {mode === 'login'
            ? <>New here? <Link to="/register">Join the studio</Link></>
            : <>Already a member? <Link to="/login">Sign in</Link></>}
        </p>
      </form>
      <section className="glass-card form-card" aria-label="Demo accounts">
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
