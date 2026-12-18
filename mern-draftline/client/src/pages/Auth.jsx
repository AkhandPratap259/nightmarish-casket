import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, DEMO, DEMO_PASSWORD, DIFFICULTIES, DISCIPLINES, disciplineLabel } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Auth({ mode }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'member', city: '',
    preferredDiscipline: 'housing', skillLevel: 'practice', comfortMinutes: 45
  });
  const [error, setError] = useState('');
  const isRegister = mode === 'register';

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      const d = isRegister
        ? await authApi.register(form.name, form.email, form.password, {
          role: form.role, city: form.city, preferredDiscipline: form.preferredDiscipline,
          skillLevel: form.skillLevel, comfortMinutes: Number(form.comfortMinutes)
        })
        : await authApi.login(form.email, form.password);
      login(d.token, d.user);
      navigate('/sessions');
    } catch (err) { setError(err.message); }
  }
  async function demo(email) {
    setError('');
    try {
      const d = await authApi.login(email, DEMO_PASSWORD);
      login(d.token, d.user);
      navigate('/sessions');
    } catch (err) { setError(err.message); }
  }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <main id="main" className="wrap page" tabIndex={-1}>
      <div className="auth-card glass panel">
        <h1>{isRegister ? 'Join Draftline' : 'Sign in'}</h1>
        <p className="muted">
          {isRegister
            ? 'Your preferred discipline and comfort length personalise every Draft Fit Score.'
            : 'Welcome back to the studio.'}
        </p>
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <form className="form-grid" onSubmit={submit}>
          {isRegister && (
            <label className="span-2">Name
              <input required value={form.name} onChange={set('name')} autoComplete="name" />
            </label>
          )}
          <label className="span-2">Email
            <input required type="email" value={form.email} onChange={set('email')} autoComplete="email" />
          </label>
          <label className="span-2">Password
            <input required type="password" value={form.password} onChange={set('password')} autoComplete={isRegister ? 'new-password' : 'current-password'} />
          </label>
          {isRegister && (
            <>
              <label>I am a
                <select value={form.role} onChange={set('role')}>
                  <option value="member">Member (book sessions)</option>
                  <option value="architect">Architect (run sessions)</option>
                </select>
              </label>
              <label>City
                <input value={form.city} onChange={set('city')} />
              </label>
              <label>Preferred discipline
                <select value={form.preferredDiscipline} onChange={set('preferredDiscipline')}>
                  {DISCIPLINES.map((h) => <option key={h} value={h}>{disciplineLabel(h)}</option>)}
                </select>
              </label>
              <label>Experience level
                <select value={form.skillLevel} onChange={set('skillLevel')}>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label className="span-2">Comfortable session length (minutes)
                <input type="number" min="15" max="240" value={form.comfortMinutes} onChange={set('comfortMinutes')} />
              </label>
            </>
          )}
          <button type="submit" className="btn span-2">{isRegister ? 'Create account' : 'Sign in'}</button>
        </form>
        <section aria-label="Demo logins">
          <h2>Demo logins</h2>
          <p className="muted">Seeded demo accounts, password <span className="mono">{DEMO_PASSWORD}</span>:</p>
          <div className="demo-row">
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="btn btn-ghost" onClick={() => demo(d.email)}>{d.label}</button>
            ))}
          </div>
        </section>
        <p className="muted">
          {isRegister
            ? <>Already joined? <Link to="/login">Sign in</Link></>
            : <>New to Draftline? <Link to="/register">Join Draftline</Link></>}
        </p>
      </div>
    </main>
  );
}
