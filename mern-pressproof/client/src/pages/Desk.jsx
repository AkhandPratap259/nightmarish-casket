import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { deskApi, storiesApi, claimsApi, NEXT_STATUS, PIPELINE, SOURCE_TYPES, VERDICT_LABELS } from '../api';
import CredGauge from '../components/CredGauge';
import { StatusPill, VerdictStamp } from '../components/StoryCard';

const SOURCE_LABELS = {
  'primary-document': 'Primary document',
  'official-statement': 'Official statement',
  expert: 'Expert source',
  eyewitness: 'Eyewitness account',
  'secondary-report': 'Secondary report',
  'social-post': 'Social post'
};

function EvidenceForm({ onAdd, disabled }) {
  const [label, setLabel] = useState('');
  const [sourceType, setSourceType] = useState('primary-document');
  const [stance, setStance] = useState('supporting');
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  async function submit(e) {
    e.preventDefault();
    setMsg('');
    try {
      await onAdd({ label, sourceType, stance, url });
      setLabel(''); setUrl(''); setMsg('Evidence filed.');
    } catch (err) { setMsg(err.message); }
  }
  return (
    <form className="ev-form" onSubmit={submit}>
      <h4>File evidence</h4>
      <label>What is it?
        <input value={label} onChange={(e) => setLabel(e.target.value)} required disabled={disabled} placeholder="e.g. Revised timetable, transport office" />
      </label>
      <div className="form-row">
        <label>Source type
          <select value={sourceType} onChange={(e) => setSourceType(e.target.value)} disabled={disabled}>
            {SOURCE_TYPES.map((t) => <option key={t} value={t}>{SOURCE_LABELS[t]}</option>)}
          </select>
        </label>
        <label>Stance
          <select value={stance} onChange={(e) => setStance(e.target.value)} disabled={disabled}>
            <option value="supporting">Supporting</option>
            <option value="contested">Contested</option>
            <option value="neutral">Neutral</option>
          </select>
        </label>
      </div>
      <label>Source link (optional)
        <input value={url} onChange={(e) => setUrl(e.target.value)} disabled={disabled} placeholder="https://…" inputMode="url" />
      </label>
      <button className="btn btn-red" type="submit" disabled={disabled}>Add to the file</button>
      {msg && <p className="form-msg" role="status">{msg}</p>}
    </form>
  );
}

export default function Desk({ user }) {
  const [queue, setQueue] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [leftW, setLeftW] = useState(300);
  const [rightW, setRightW] = useState(300);
  const drag = useRef(null);

  const load = useCallback(async () => {
    const [q, a, c] = await Promise.all([deskApi.queue(), deskApi.analytics(), claimsApi.list()]);
    setQueue(q);
    setAnalytics(a);
    setClaims(c);
    return q;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const q = await load();
        if (q.length) setSelectedId(q[0]._id);
      } catch (e) {
        setError(e.message || 'Could not load the desk');
      } finally {
        setLoading(false);
      }
    })();
  }, [load]);

  useEffect(() => {
    if (!selectedId) { setSelected(null); return; }
    let cancelled = false;
    storiesApi.get(selectedId).then((s) => { if (!cancelled) setSelected(s); }).catch(() => {});
    return () => { cancelled = true; };
  }, [selectedId]);

  function startDrag(side, e) {
    e.preventDefault();
    drag.current = { side, startX: e.clientX, startLeft: leftW, startRight: rightW };
    const move = (ev) => {
      if (!drag.current) return;
      const dx = ev.clientX - drag.current.startX;
      if (drag.current.side === 'left') setLeftW(Math.max(220, Math.min(460, drag.current.startLeft + dx)));
      else setRightW(Math.max(220, Math.min(460, drag.current.startRight - dx)));
    };
    const up = () => {
      drag.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  async function advance(status) {
    setActionMsg('');
    try {
      const updated = await storiesApi.setStatus(selected._id, status);
      setSelected(updated);
      setQueue((q) => q.map((s) => (s._id === updated._id ? updated : s)).filter((s) => s.status !== 'published' && s.status !== 'debunked'));
      setActionMsg(`Moved to ${status}.`);
      if (status === 'published' || status === 'debunked') {
        setSelectedId((prev) => {
          const rest = queue.filter((s) => s._id !== selected._id);
          return rest.length ? rest[0]._id : null;
        });
      }
    } catch (e) {
      setActionMsg(e.message);
    }
  }

  async function addEvidence(data) {
    const updated = await storiesApi.addEvidence(selected._id, data);
    setSelected(updated);
  }

  if (!user) {
    return (
      <div className="page-narrow">
        <h1 className="page-title">THE NEWSROOM DESK</h1>
        <p className="state-msg">Sign in as a reporter or editor to work the desk. <Link to="/login">Sign in</Link></p>
      </div>
    );
  }
  if (user.role === 'reader') {
    return (
      <div className="page-narrow">
        <h1 className="page-title">THE NEWSROOM DESK</h1>
        <p className="state-msg">The desk is for reporters and editors. Readers can <Link to="/tip">send a tip</Link> or follow the <Link to="/claims">fact-check ledger</Link>.</p>
      </div>
    );
  }

  const next = selected ? NEXT_STATUS[selected.status] || [] : [];
  const maxTopic = analytics ? Math.max(1, ...analytics.topicCounts.map((t) => t.count)) : 1;

  return (
    <div className="desk">
      <header className="desk-head">
        <h1 className="page-title">THE NEWSROOM DESK</h1>
        <p className="desk-sub">Queue on the left, story in the middle, live figures on the right. Drag the dividers to resize the panes.</p>
      </header>
      {loading && <p className="state-msg" role="status">Opening the desk…</p>}
      {error && <p className="state-msg state-error" role="alert">{error}</p>}
      {!loading && !error && (
        <div className="workspace">
          <section className="pane pane-left" style={{ flexBasis: leftW }} aria-label="Verification queue">
            <h2>QUEUE · {queue.length}</h2>
            {queue.length === 0 ? (
              <p className="state-msg">Queue clear. Every tip is published, debunked or waiting for a reader.</p>
            ) : (
              <ul className="queue-list">
                {queue.map((s) => (
                  <li key={s._id}>
                    <button
                      className={selectedId === s._id ? 'queue-item queue-item-on' : 'queue-item'}
                      onClick={() => setSelectedId(s._id)}
                      aria-current={selectedId === s._id}
                    >
                      <span className="queue-title">{s.title}</span>
                      <span className="queue-meta"><StatusPill status={s.status} /> <span>{s.topic}</span> <span>CRED {s.credibility ? s.credibility.score : 0}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="divider" role="separator" aria-label="Resize queue pane" tabIndex={0}
            onPointerDown={(e) => startDrag('left', e)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setLeftW((w) => Math.max(220, w - 20));
              if (e.key === 'ArrowRight') setLeftW((w) => Math.min(460, w + 20));
            }} />
          <section className="pane pane-mid" aria-label="Story detail">
            {!selected ? (
              <p className="state-msg">Pick a story from the queue.</p>
            ) : (
              <article className="desk-story">
                <div className="story-card-top">
                  <span className="kicker">{selected.topic}{selected.location ? ` · ${selected.location}` : ''}</span>
                  <StatusPill status={selected.status} />
                </div>
                <h2 className="desk-story-title">{selected.title}</h2>
                <p>{selected.summary}</p>
                {selected.body && <p className="desk-body">{selected.body}</p>}
                <p className="desk-byline">Tipped by {selected.submittedBy ? selected.submittedBy.name : 'a reader'}{selected.assignee ? ` · assigned to ${selected.assignee.name}` : ' · unassigned'}</p>

                <ol className="pipeline pipeline--desk" aria-label="Verification pipeline">
                  {PIPELINE.map((s) => {
                    const idx = PIPELINE.indexOf(selected.status);
                    const si = PIPELINE.indexOf(s);
                    return <li key={s} className={si < idx ? 'done' : si === idx ? 'now' : ''}><span className="pipe-num">{si + 1}</span><span>{s}</span></li>;
                  })}
                  {selected.status === 'debunked' && <li className="now"><span className="pipe-num">✕</span><span>debunked</span></li>}
                </ol>

                <div className="cred-row">
                  <CredGauge score={selected.credibility ? selected.credibility.score : 0} band={selected.credibility ? selected.credibility.band : 'Unverified'} />
                  <div className="factors">
                    <h3>Why this score</h3>
                    {selected.credibility && selected.credibility.factors.length === 0 && <p>No evidence on file yet — the score is 0 until something is filed.</p>}
                    <ul>
                      {(selected.credibility ? selected.credibility.factors : []).map((f, i) => (
                        <li key={i}><span>{f.label}</span><strong>{f.points > 0 ? `+${f.points}` : f.points}</strong></li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="desk-actions">
                  {next.map((s) => (
                    <button key={s} className={s === 'published' ? 'btn btn-red' : s === 'debunked' ? 'btn btn-ghost-danger' : 'btn btn-ink'} onClick={() => advance(s)}>
                      {s === 'published' ? 'Publish' : s === 'debunked' ? 'Mark debunked' : `Move to ${s}`}
                    </button>
                  ))}
                  {next.length === 0 && <p className="form-msg">This story is closed — published stories take corrections, not moves.</p>}
                </div>
                {actionMsg && <p className="form-msg" role="status">{actionMsg}</p>}

                <h3 className="section-head">Evidence on file · {(selected.evidence || []).length}</h3>
                {(selected.evidence || []).length === 0 ? (
                  <p className="state-msg">No evidence yet. File the first item below.</p>
                ) : (
                  <ul className="evidence-list">
                    {selected.evidence.map((ev, i) => (
                      <li key={i}>
                        <span className={`ev-stance ev-${ev.stance}`}>{ev.stance}</span>
                        <span className="ev-label">{ev.label}</span>
                        <span className="ev-type">{SOURCE_LABELS[ev.sourceType] || ev.sourceType}</span>
                        {ev.url && <a href={ev.url} target="_blank" rel="noreferrer">source ↗</a>}
                      </li>
                    ))}
                  </ul>
                )}
                {selected.status !== 'published' && <EvidenceForm onAdd={addEvidence} />}
                <p className="desk-link"><Link to={`/story/${selected._id}`}>Open the public story page →</Link></p>
              </article>
            )}
          </section>
          <div className="divider" role="separator" aria-label="Resize figures pane" tabIndex={0}
            onPointerDown={(e) => startDrag('right', e)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') setRightW((w) => Math.min(460, w + 20));
              if (e.key === 'ArrowRight') setRightW((w) => Math.max(220, w - 20));
            }} />
          <aside className="pane pane-right" style={{ flexBasis: rightW }} aria-label="Live figures">
            <h2>LIVE FIGURES</h2>
            {analytics && (
              <>
                <div className="fig"><strong>{analytics.total}</strong><span>tips on the desk</span></div>
                <div className="fig"><strong>{analytics.publishedCount}</strong><span>published</span></div>
                <div className="fig"><strong>{analytics.medianHoursToPublish === null ? '—' : `${analytics.medianHoursToPublish}h`}</strong><span>median tip → publish</span></div>
                <div className="fig"><strong>{analytics.avgCredibility === null ? '—' : `${analytics.avgCredibility}/100`}</strong><span>average credibility</span></div>
                <h3>Stories per topic</h3>
                <ul className="heat">
                  {analytics.topicCounts.map((t) => (
                    <li key={t.topic}>
                      <span>{t.topic}</span>
                      <span className="heat-bar"><span style={{ width: `${(t.count / maxTopic) * 100}%` }} /></span>
                      <strong>{t.count}</strong>
                    </li>
                  ))}
                </ul>
                <h3>Fact-check verdicts</h3>
                <ul className="verdict-counts">
                  {Object.entries(analytics.verdictCounts).map(([v, n]) => (
                    <li key={v}><VerdictStamp verdict={v} /><strong>{n}</strong></li>
                  ))}
                  {Object.keys(analytics.verdictCounts).length === 0 && <li>No verdicts yet.</li>}
                </ul>
              </>
            )}
            <h3>Open claims</h3>
            {claims.filter((c) => c.verdict === 'unverified').length === 0 ? (
              <p className="state-msg">No unchecked claims.</p>
            ) : (
              <ul className="mini-claims">
                {claims.filter((c) => c.verdict === 'unverified').slice(0, 5).map((c) => (
                  <li key={c._id}><Link to="/claims">“{c.statement}”</Link></li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
