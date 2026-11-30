import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Auth() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/shelf" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await register(name, email, password);
      navigate('/shelf');
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  function fillDemo(role) {
    setMode('login');
    setEmail(role === 'librarian' ? 'librarian@shiori.example' : 'member@shiori.example');
    setPassword('Shiori123!');
    setError('');
  }

  return (
    <div className="page page-auth">
      <div className="auth-card">
        <p className="kicker"><span className="kicker-seal">印</span> {mode === 'login' ? 'Welcome back' : 'Join the library'}</p>
        <h1>{mode === 'login' ? 'Sign in' : 'Create an account'}</h1>
        <p className="page-sub">Members borrow and reserve. Librarians run the desk.</p>

        <div className="auth-tabs" role="tablist" aria-label="Sign in or register">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'auth-tab auth-tab--active' : 'auth-tab'} onClick={() => setMode('login')}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'auth-tab auth-tab--active' : 'auth-tab'} onClick={() => setMode('register')}>Register</button>
        </div>

        <form onSubmit={submit} className="form-grid">
          {mode === 'register' && (
            <label className="form-wide">Your name
              <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
          )}
          <label className="form-wide">Email
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="form-wide">Password
            <input required type="password" minLength="8" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            {mode === 'register' && <span className="field-hint">At least 8 characters.</span>}
          </label>
          {error && <p className="form-error form-wide" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-large form-wide" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create my account'}
          </button>
        </form>

        <div className="demo-box">
          <p>Try it without registering — demo accounts, password <code>Shiori123!</code>:</p>
          <div className="demo-buttons">
            <button type="button" className="btn btn-ghost" onClick={() => fillDemo('member')}>Fill member demo</button>
            <button type="button" className="btn btn-ghost" onClick={() => fillDemo('librarian')}>Fill librarian demo</button>
          </div>
          <p className="field-hint">member@shiori.example has a loan, two on-time returns and a queued reservation. librarian@shiori.example runs the desk.</p>
        </div>
      </div>
    </div>
  );
}
