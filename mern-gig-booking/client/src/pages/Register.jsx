import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const GENRE_OPTIONS = ['Indie Rock', 'Acoustic', 'Soul', 'Blues', 'Electronic', 'Fusion', 'Folk', 'Jazz', 'R&B', 'Alternative', 'Rock', 'Dance', 'World'];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'musician', city: '', actName: '', genres: [], expectedFee: '', typicalAudience: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleGenre(g) {
    setForm((f) => ({
      ...f,
      genres: f.genres.includes(g) ? f.genres.filter((x) => x !== g) : [...f.genres, g]
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await register(form.name.trim(), form.email.trim(), form.password, {
        role: form.role,
        city: form.city.trim(),
        actName: form.actName.trim(),
        genres: form.genres,
        expectedFee: Number(form.expectedFee) || 0,
        typicalAudience: Number(form.typicalAudience) || 120
      });
      navigate(user.role === 'venue' ? '/venue-desk' : user.role === 'musician' ? '/browse' : '/tonight');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="wrap" style={{ maxWidth: '640px' }}>
        <div className="page-head">
          <span className="kicker">Join the bill</span>
          <h1>Create your account</h1>
          <p className="lede">Pick a role. Musicians add their act and expected fee so the match score can do its work.</p>
        </div>
        <div className="clay">
          {error && <p className="alert error" role="alert">{error}</p>}
          <form onSubmit={submit} noValidate>
            <div className="form-row">
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="email">Email</label>
                <input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="password">Password (8+ characters)</label>
                <input id="password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} />
              </div>
              <div className="field">
                <label htmlFor="role">I am a…</label>
                <select id="role" value={form.role} onChange={(e) => set('role', e.target.value)}>
                  <option value="musician">Musician / act</option>
                  <option value="venue">Venue</option>
                  <option value="fan">Fan</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="city">City</label>
              <input id="city" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Mumbai" />
            </div>
            {form.role === 'musician' && (
              <>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor="actName">Act name</label>
                    <input id="actName" value={form.actName} onChange={(e) => set('actName', e.target.value)} placeholder="e.g. Arjun & The Monsoon" />
                  </div>
                  <div className="field">
                    <label htmlFor="expectedFee">Expected fee (₹ per gig)</label>
                    <input id="expectedFee" type="number" min="0" value={form.expectedFee} onChange={(e) => set('expectedFee', e.target.value)} placeholder="e.g. 20000" />
                  </div>
                </div>
                <fieldset style={{ border: '2px solid var(--ink)', borderRadius: '10px', marginBottom: '16px', padding: '12px' }}>
                  <legend style={{ fontWeight: 800, padding: '0 6px' }}>Genres you play</legend>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {GENRE_OPTIONS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`btn small ${form.genres.includes(g) ? 'primary' : 'ghost'}`}
                        aria-pressed={form.genres.includes(g)}
                        onClick={() => toggleGenre(g)}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </>
            )}
            <button type="submit" className="btn primary" disabled={busy} style={{ width: '100%' }}>
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </form>
          <p style={{ marginTop: '16px' }}>Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}
