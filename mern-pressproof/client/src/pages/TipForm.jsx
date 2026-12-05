import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { storiesApi, TOPICS } from '../api';

export default function TipForm({ user }) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [topic, setTopic] = useState('Civic');
  const [location, setLocation] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    setBusy(true);
    try {
      const story = await storiesApi.create({ title, summary, body, topic, location });
      navigate(`/story/${story._id}`);
    } catch (err) {
      if (err.status === 409 && err.existingId) {
        setMsg(`${err.message} — the desk already has it.`);
      } else {
        setMsg(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <div className="page-narrow">
        <h1 className="page-title">SEND A TIP</h1>
        <p className="state-msg">Sign in to send a tip — the desk needs to know who to come back to. <Link to="/login">Sign in</Link></p>
      </div>
    );
  }

  return (
    <div className="page-narrow">
      <h1 className="page-title">SEND A TIP</h1>
      <p className="page-sub">What happened, where, and what you saw. The desk checks everything before anything is published — a tip is a lead, not a story, until the evidence lands.</p>
      <form className="ev-form tip-form" onSubmit={submit}>
        <label>Headline
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={140} placeholder="What happened, in one line" />
        </label>
        <label>Summary — the facts as you know them
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} required rows={3} placeholder="Two or three sentences. Stick to what you saw or can point to." />
        </label>
        <label>More detail (optional)
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="Times, names, links, photos you can share — anything that helps the desk check it." />
        </label>
        <div className="form-row">
          <label>Topic
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label>Where?
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Street, area or venue" />
          </label>
        </div>
        {msg && <p className="form-error" role="alert">{msg}</p>}
        <button className="btn btn-red" type="submit" disabled={busy}>{busy ? 'Filing…' : 'File the tip'}</button>
      </form>
      <p className="desk-link"><Link to="/">← Back to the front page</Link></p>
    </div>
  );
}
