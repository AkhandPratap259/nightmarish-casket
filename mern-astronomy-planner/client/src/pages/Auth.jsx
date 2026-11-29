import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api, setToken } from '../api.js';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../config.js';

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: DEMO_EMAIL, password: DEMO_PASSWORD, latitude: 28.6 });
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false); const [ok, setOk] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setError(''); setOk(''); setLoading(true);
    try {
      const res = mode === 'login' ? await api.login({ email: form.email, password: form.password }) : await api.register(form);
      setToken(res.token); setOk('Signed in — welcome back.'); navigate('/dashboard');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  return (
    <main className="page wrap" id="main"><div style={{ maxWidth: 520, margin: '0 auto' }}>
      <h1>{mode === 'login' ? 'Sign in' : 'Create an account'}</h1>
      <p className="lede">Demo login: <strong>demo@astrolog.example</strong> / <strong>AstroLog123!</strong></p>
      <form onSubmit={submit} className="card" aria-label={mode === 'login' ? 'Sign in form' : 'Register form'}>
        {mode === 'register' && <div className="field"><label htmlFor="name">Name</label><input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
        <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} /></div>
        {mode === 'register' && <div className="field"><label htmlFor="lat">Latitude (degrees)</label><input id="lat" type="number" step="0.1" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: parseFloat(e.target.value) })} /></div>}
        {error && <p className="error" role="alert">{error}</p>}
        {ok && <p className="status" role="status" aria-live="polite">{ok}</p>}
        <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      </form>
      <p style={{ marginTop: '1rem' }}>{mode === 'login' ? 'No account yet? ' : 'Already have an account? '}<button className="btn btn-ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Register' : 'Sign in'}</button></p>
      <p><Link to="/">← Back home</Link></p>
    </div></main>
  );
}
