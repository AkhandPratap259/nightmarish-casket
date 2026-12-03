import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { CAUSES, SKILLS } from '../api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('volunteer');
  const [neighbourhood, setNeighbourhood] = useState('');
  const [skills, setSkills] = useState([]);
  const [causes, setCauses] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function toggle(list, value, setList) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await register(name.trim(), email.trim(), password, {
        role, neighbourhood, skills, causes
      });
      navigate('/opportunities');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="register-title">
        <div className="panel" style={{ maxWidth: 640, margin: '0 auto' }}>
          <p className="eyebrow">Join the neighbourhood</p>
          <h1 id="register-title" style={{ fontSize: '2.2rem' }}>Create your account</h1>
          {error && <div className="alert error" role="alert">{error}</div>}
          <form onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="reg-name">Full name</label>
              <input id="reg-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="two-col">
              <div className="field">
                <label htmlFor="reg-email">Email</label>
                <input id="reg-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="reg-password">Password</label>
                <input id="reg-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                <p className="hint">At least 8 characters.</p>
              </div>
            </div>
            <div className="field">
              <label htmlFor="reg-role">I want to join as</label>
              <select id="reg-role" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="volunteer">Volunteer — I want to help</option>
                <option value="organiser">Organiser — I run opportunities</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="reg-area">Neighbourhood</label>
              <input id="reg-area" value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} placeholder="e.g. Civil Lines" />
            </div>
            <div className="field">
              <span style={{ fontWeight: 700, fontSize: '0.92rem', display: 'block', marginBottom: 6 }}>Skills you can offer</span>
              <div className="chip-row">
                {SKILLS.map((s) => (
                  <button key={s} type="button" className="chip" aria-pressed={skills.includes(s)} onClick={() => toggle(skills, s, setSkills)}>{s}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <span style={{ fontWeight: 700, fontSize: '0.92rem', display: 'block', marginBottom: 6 }}>Causes you care about</span>
              <div className="chip-row">
                {CAUSES.map((c) => (
                  <button key={c} type="button" className="chip" aria-pressed={causes.includes(c)} onClick={() => toggle(causes, c, setCauses)}>{c}</button>
                ))}
              </div>
            </div>
            <button className="btn block" type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
          </form>
          <p style={{ marginTop: 18, marginBottom: 0 }}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
