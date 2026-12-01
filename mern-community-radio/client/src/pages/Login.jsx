import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('manager@airwave.example');
  const [password, setPassword] = useState('Airwave123!');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return (
    <div className="page page-in auth-page">
      <div className="auth-card">
        <p className="kicker">SIGN IN</p>
        <h1>Back on air</h1>
        <p className="page-lede">Sign in to request songs, schedule shows or open the station desk.</p>
        {error && <p className="alert alert-error" role="alert">{error}</p>}
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          <button className="btn btn-solid btn-block" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="demo-box">
          <p><strong>Demo accounts</strong> — password for all three is <code>Airwave123!</code></p>
          <ul>
            <li>Manager — manager@airwave.example</li>
            <li>Presenter — presenter@airwave.example</li>
            <li>Listener — listener@airwave.example</li>
          </ul>
        </div>
        <p className="auth-switch">No account yet? <Link to="/register">Join the air</Link></p>
      </div>
    </div>
  );
}
