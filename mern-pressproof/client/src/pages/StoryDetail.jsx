import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { storiesApi } from '../api';
import CredGauge from '../components/CredGauge';
import { StatusPill } from '../components/StoryCard';

const SOURCE_LABELS = {
  'primary-document': 'Primary document',
  'official-statement': 'Official statement',
  expert: 'Expert source',
  eyewitness: 'Eyewitness account',
  'secondary-report': 'Secondary report',
  'social-post': 'Social post'
};

export default function StoryDetail({ user }) {
  const { id } = useParams();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [correction, setCorrection] = useState('');
  const [flagged, setFlagged] = useState(false);

  useEffect(() => {
    let cancelled = false;
    storiesApi.get(id)
      .then((s) => { if (!cancelled) setStory(s); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  async function flag() {
    try {
      const r = await storiesApi.flag(id);
      setFlagged(true);
      setMsg(`Flagged for review. This story now has ${r.flags} flag${r.flags === 1 ? '' : 's'}.`);
    } catch (e) { setMsg(e.message); }
  }

  async function submitCorrection(e) {
    e.preventDefault();
    try {
      const c = await storiesApi.addCorrection(id, correction);
      setStory((s) => ({ ...s, corrections: [c, ...(s.corrections || [])] }));
      setCorrection('');
      setMsg('Correction posted on the story.');
    } catch (err) { setMsg(err.message); }
  }

  if (loading) return <div className="page-narrow"><p className="state-msg" role="status">Fetching the story…</p></div>;
  if (error || !story) {
    return (
      <div className="page-narrow">
        <h1 className="page-title">STORY NOT FOUND</h1>
        <p className="state-msg">{error || 'That story is not on file.'}</p>
        <p><Link to="/">Back to the front page</Link></p>
      </div>
    );
  }

  const canCorrect = user && ['editor', 'admin'].includes(user.role);
  return (
    <article className="page-narrow story-page">
      <div className="story-card-top">
        <span className="kicker">{story.topic}{story.location ? ` · ${story.location}` : ''}</span>
        <StatusPill status={story.status} />
      </div>
      <h1 className="story-page-title">{story.title}</h1>
      <p className="story-page-summary">{story.summary}</p>
      <p className="desk-byline">
        Tipped by {story.submittedBy ? story.submittedBy.name : 'a reader'}
        {story.publishedAt ? ` · Published ${new Date(story.publishedAt).toLocaleDateString('en-GB')}` : ''}
        {story.flags ? ` · ${story.flags} flag${story.flags === 1 ? '' : 's'}` : ''}
      </p>
      {story.body && <div className="story-body"><p>{story.body}</p></div>}

      <section className="cred-section" aria-label="Credibility">
        <div className="cred-row">
          <CredGauge score={story.credibility ? story.credibility.score : 0} band={story.credibility ? story.credibility.band : 'Unverified'} />
          <div className="factors">
            <h2>Why this score</h2>
            <p className="factors-note">The score is computed from the evidence below — every point is shown, none is hidden.</p>
            <ul>
              {(story.credibility ? story.credibility.factors : []).map((f, i) => (
                <li key={i}><span>{f.label}</span><strong>{f.points > 0 ? `+${f.points}` : f.points}</strong></li>
              ))}
              {(!story.credibility || story.credibility.factors.length === 0) && <li><span>No evidence on file yet</span><strong>0</strong></li>}
            </ul>
          </div>
        </div>
      </section>

      <section aria-label="Evidence">
        <h2 className="section-head">EVIDENCE ON FILE · {(story.evidence || []).length}</h2>
        {(story.evidence || []).length === 0 ? (
          <p className="state-msg">No evidence filed yet — the desk is still checking.</p>
        ) : (
          <ul className="evidence-list">
            {story.evidence.map((ev, i) => (
              <li key={i}>
                <span className={`ev-stance ev-${ev.stance}`}>{ev.stance}</span>
                <span className="ev-label">{ev.label}</span>
                <span className="ev-type">{SOURCE_LABELS[ev.sourceType] || ev.sourceType}</span>
                {ev.url && <a href={ev.url} target="_blank" rel="noreferrer">source ↗</a>}
                {ev.note && <span className="ev-note">{ev.note}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Verification history">
        <h2 className="section-head">HOW IT GOT HERE</h2>
        <ol className="history-list">
          {(story.history || []).map((h, i) => (
            <li key={i}><strong>{h.status}</strong> · {new Date(h.at).toLocaleString('en-GB')}{h.by ? ` · ${h.by.name}` : ''}</li>
          ))}
        </ol>
      </section>

      {(story.corrections || []).length > 0 && (
        <section aria-label="Corrections">
          <h2 className="section-head">CORRECTIONS · {story.corrections.length}</h2>
          <ul className="corrections-list">
            {story.corrections.map((c) => (
              <li key={c._id}>
                <p>{c.text}</p>
                <span>{new Date(c.createdAt).toLocaleDateString('en-GB')}{c.createdBy ? ` · ${c.createdBy.name}` : ''}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="story-actions">
        {user && !flagged && <button className="btn btn-ink" onClick={flag}>Flag for review</button>}
        {flagged && <p className="form-msg">Thanks — the desk has your flag.</p>}
      </div>
      {canCorrect && (
        <form className="ev-form" onSubmit={submitCorrection}>
          <h3>Post a correction</h3>
          <label>Correction
            <textarea value={correction} onChange={(e) => setCorrection(e.target.value)} required rows={3} placeholder="What was wrong, and what is right?" />
          </label>
          <button className="btn btn-red" type="submit">Post correction</button>
        </form>
      )}
      {msg && <p className="form-msg" role="status">{msg}</p>}
      <p className="desk-link"><Link to="/">← Back to the front page</Link></p>
    </article>
  );
}
