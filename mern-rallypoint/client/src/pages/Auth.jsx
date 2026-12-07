import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, DEMO, DEMO_PASSWORD, setToken } from '../api.js';
import { useAuth } from '../App.jsx';
import MagneticButton from '../components/MagneticButton.jsx';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { login, setUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [role, setRole] = useState('player');
  const [skill, setSkill] = useState(60);
  const [stamina, setStamina] = useState(60);
  const [position, setPosition] = useState('MF');
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) { await login(email, password); }
      else {
        const d = await authApi.register(name, email, password, { role, skill, stamina, position });
        setToken(d.token); setUser(d.user);
      }
      navigate('/courts');
    } catch (err) { setError(err.message); }
  };
  const demoLogin = async (demoEmail) => {
    setError('');
    try { await login(demoEmail, DEMO_PASSWORD); navigate('/courts'); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 40, paddingBottom: 48 }}>
        <div className="card form-card">
          <span className="eyebrow">{isLogin ? 'Welcome back' : 'Join the game'}</span>
          <h1 style={{ fontSize: 40, marginTop: 12 }}>{isLogin ? 'Sign in' : 'Create your player'}</h1>
          <p className="drop-hint">{isLogin ? 'Pick a demo account below, or use your own.' : 'Your skill, stamina and favourite position feed straight into the team-balance maths.'}</p>
          {error && <p className="error-box" role="alert">{error}</p>}
          <form onSubmit={submit}>
            {!isLogin && (
              <div className="field">
                <label htmlFor="a-name">Name</label>
                <input id="a-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
            )}
            <div className="field">
              <label htmlFor="a-email">Email</label>
              <input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div className="field">
              <label htmlFor="a-password">Password</label>
              <input id="a-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={isLogin ? 'current-password' : 'new-password'} />
            </div>
            {!isLogin && (
              <>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="a-role">Role</label>
                    <select id="a-role" value={role} onChange={(e) => setRole(e.target.value)}>
                      <option value="player">Player</option>
                      <option value="organiser">Organiser</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="a-position">Favourite position</label>
                    <input id="a-position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="e.g. GK, FW, PG" />
                  </div>
                </div>
                <div className="field-row">
                  <div className="field">
                    <label htmlFor="a-skill">Skill (0–100): {skill}</label>
                    <input id="a-skill" type="range" min="0" max="100" value={skill} onChange={(e) => setSkill(Number(e.target.value))} />
                  </div>
                  <div className="field">
                    <label htmlFor="a-stamina">Stamina (0–100): {stamina}</label>
                    <input id="a-stamina" type="range" min="0" max="100" value={stamina} onChange={(e) => setStamina(Number(e.target.value))} />
                  </div>
                </div>
              </>
            )}
            <MagneticButton type="submit" className="btn-red btn-block">{isLogin ? 'Sign in' : 'Create account'}</MagneticButton>
          </form>
          <p style={{ marginTop: 14 }}>
            {isLogin ? <>No account yet? <Link to="/register">Create one</Link>.</> : <>Already playing? <Link to="/login">Sign in</Link>.</>}
          </p>
          <h2 style={{ fontSize: 20, marginTop: 18 }}>Demo accounts</h2>
          <div className="demo-list">
            {DEMO.map((d) => (
              <button key={d.email} type="button" className="btn btn-sm" onClick={() => demoLogin(d.email)}>{d.label} — {d.email}</button>
            ))}
          </div>
          <p className="drop-hint" style={{ marginTop: 10 }}>Demo password for all three: <strong>{DEMO_PASSWORD}</strong></p>
        </div>
      </div>
    </div>
  );
}
