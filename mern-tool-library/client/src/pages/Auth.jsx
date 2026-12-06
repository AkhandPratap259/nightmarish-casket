import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi, setToken, DEMO, DEMO_PASSWORD } from '../api.js';
export default function Auth({ mode, onAuth }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const r = mode === 'login' ? await authApi.login(email, password) : await authApi.register(name, email, password, { role });
      setToken(r.token); onAuth(r.user); nav('/tools');
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function demo(d) {
    setError(''); setBusy(true);
    try { const r = await authApi.login(d.email, DEMO_PASSWORD); setToken(r.token); onAuth(r.user); nav('/tools'); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <main className="page auth-page" id="main" tabIndex={-1}>
      <h1>{mode === 'login' ? 'Sign in to the shed' : 'Join the shed'}</h1>
      <p className="lede">One account borrows tools, books repairs and lends what you own.</p>
      <form onSubmit={submit} className="form-card">
        {mode === 'register' && (<label>Your name<input value={name} onChange={e => setName(e.target.value)} required /></label>)}
        <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} /></label>
        {mode === 'register' && (<label>I mostly want to<select value={role} onChange={e => setRole(e.target.value)}><option value="member">Borrow (member)</option><option value="lender">Lend my tools</option><option value="repairer">Fix things</option></select></label>)}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
      <div className="demo-box">
        <h2>Try it as a demo account</h2>
        <p>Password for all four: <code>{DEMO_PASSWORD}</code></p>
        <div className="demo-grid">{DEMO.map(d => <button key={d.email} type="button" className="btn" onClick={() => demo(d)} disabled={busy}>{d.label}</button>)}</div>
      </div>
      <p>{mode === 'login' ? <>New here? <Link to="/register">Create an account</Link></> : <>Already a member? <Link to="/login">Sign in</Link></>}</p>
    </main>
  );
}
