import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { loginWith } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'adopter', city: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function validate() {
    const e = {};
    if (!isLogin && !form.name.trim()) e.name = 'Name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const result = isLogin
        ? await api.login({ email: form.email, password: form.password })
        : await api.register(form);
      loginWith(result);
      navigate(result.user.role === 'shelter' && result.user.shelter ? `/dashboard/${result.user.shelter}` : '/browse');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  function fillDemo(role) {
    setForm({
      ...form,
      email: role === 'shelter' ? 'demo-shelter@pawhaven.example' : 'demo-adopter@pawhaven.example',
      password: 'PawHaven123!'
    });
  }

  return (
    <section className="section" aria-labelledby="auth-title">
      <div className="container">
        <div className="form-card" style={{ marginInline: 'auto' }}>
          <p className="eyebrow">{isLogin ? 'Welcome back' : 'Create an account'}</p>
          <h1 id="auth-title">{isLogin ? 'SIGN IN' : 'JOIN PAWHAVEN'}</h1>
          <form onSubmit={submit} noValidate>
            {!isLogin && (
              <>
                <div className="field">
                  <label htmlFor="auth-name">Full name</label>
                  <input id="auth-name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} aria-describedby="auth-name-err" />
                  <span className="field-error" id="auth-name-err">{errors.name || ''}</span>
                </div>
                <div className="field">
                  <label htmlFor="auth-role">I am joining as</label>
                  <select id="auth-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="adopter">Adopter</option>
                    <option value="shelter">Shelter staff</option>
                  </select>
                  <span className="field-error" />
                </div>
                <div className="field">
                  <label htmlFor="auth-city">City (optional)</label>
                  <input id="auth-city" autoComplete="address-level2" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  <span className="field-error" />
                </div>
              </>
            )}
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input id="auth-email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-invalid={!!errors.email} aria-describedby="auth-email-err" />
              <span className="field-error" id="auth-email-err">{errors.email || ''}</span>
            </div>
            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input id="auth-password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-invalid={!!errors.password} aria-describedby="auth-password-err" />
              <span className="field-error" id="auth-password-err">{errors.password || ''}</span>
            </div>
            {error && <p className="status status-error" role="alert">{error}</p>}
            <button type="submit" className={`btn btn-gold btn-lg ${busy ? 'is-loading' : ''}`} style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <hr className="gold-rule" />
          {isLogin ? (
            <>
              <p>Try a demo account — one click fills the form, then sign in:</p>
              <div className="detail-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => fillDemo('adopter')}>Demo adopter</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => fillDemo('shelter')}>Demo shelter staff</button>
              </div>
              <p style={{ marginTop: '1rem' }}>No account yet? <Link to="/register">Create one</Link></p>
            </>
          ) : (
            <p>Already have an account? <Link to="/login">Sign in</Link></p>
          )}
        </div>
      </div>
    </section>
  );
}
