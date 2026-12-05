import { useEffect, useState } from 'react';
import { claimsApi, SOURCE_TYPES, VERDICTS, VERDICT_LABELS, TOPICS } from '../api';
import { VerdictStamp } from '../components/StoryCard';
import CredGauge from '../components/CredGauge';

const SOURCE_LABELS = {
  'primary-document': 'Primary document',
  'official-statement': 'Official statement',
  expert: 'Expert source',
  eyewitness: 'Eyewitness account',
  'secondary-report': 'Secondary report',
  'social-post': 'Social post'
};

export default function Claims({ user }) {
  const [claims, setClaims] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [openId, setOpenId] = useState(null);
  const [newClaim, setNewClaim] = useState({ statement: '', speaker: '', context: '', topic: 'Civic' });
  const [verdictForm, setVerdictForm] = useState({ verdict: 'true', summary: '' });

  const load = async () => {
    try {
      setClaims(await claimsApi.list(filter ? { verdict: filter } : {}));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [filter]);

  const canEdit = user && ['editor', 'admin'].includes(user.role);
  const canFile = user && ['reporter', 'editor', 'admin'].includes(user.role);

  async function createClaim(e) {
    e.preventDefault();
    try {
      const c = await claimsApi.create(newClaim);
      setClaims((prev) => [c, ...prev]);
      setNewClaim({ statement: '', speaker: '', context: '', topic: 'Civic' });
      setMsg('Claim filed — add evidence, then set a verdict.');
    } catch (err) { setMsg(err.message); }
  }

  async function setVerdict(id) {
    try {
      const updated = await claimsApi.setVerdict(id, verdictForm.verdict, verdictForm.summary);
      setClaims((prev) => prev.map((c) => (c._id === id ? { ...c, verdict: updated.verdict, summary: updated.summary, verdictHistory: updated.verdictHistory } : c)));
      setMsg(`Verdict set: ${VERDICT_LABELS[verdictForm.verdict]}.`);
    } catch (err) { setMsg(err.message); }
  }

  return (
    <div className="page-narrow claims-page">
      <h1 className="page-title">THE FACT-CHECK LEDGER</h1>
      <p className="page-sub">Every claim the desk has ruled on — with the verdict, the evidence and the history. Unverified claims are still open, not settled.</p>

      <div className="topic-chips" role="group" aria-label="Filter by verdict">
        <button className={!filter ? 'chip chip-on' : 'chip'} onClick={() => setFilter('')}>All verdicts</button>
        {VERDICTS.map((v) => (
          <button key={v} className={filter === v ? 'chip chip-on' : 'chip'} onClick={() => setFilter(v)}>{VERDICT_LABELS[v]}</button>
        ))}
      </div>

      {loading && <p className="state-msg" role="status">Opening the ledger…</p>}
      {error && <p className="state-msg state-error" role="alert">{error}</p>}
      {!loading && claims.length === 0 && (
        <div className="empty-state">
          <p className="empty-big">NO CLAIMS UNDER THIS VERDICT</p>
          <p>Try another verdict, or file a claim below if you are on the desk.</p>
        </div>
      )}

      <ul className="claims-list">
        {claims.map((c) => (
          <li key={c._id} className="claim-card">
            <div className="claim-top">
              <VerdictStamp verdict={c.verdict} />
              <span className="kicker">{c.topic}</span>
            </div>
            <p className="claim-statement">“{c.statement}”</p>
            {c.speaker && <p className="claim-speaker">— {c.speaker}</p>}
            {c.summary && <p className="claim-summary">{c.summary}</p>}
            <div className="claim-meta">
              <span>{(c.evidence || []).length} evidence item{(c.evidence || []).length === 1 ? '' : 's'}</span>
              <span>Checked by {c.checkedBy ? c.checkedBy.name : 'the desk'}</span>
              <span>{(c.verdictHistory || []).length} verdict{ (c.verdictHistory || []).length === 1 ? '' : 's'} on record</span>
            </div>
            <button className="btn btn-ink btn-small" onClick={() => setOpenId(openId === c._id ? null : c._id)} aria-expanded={openId === c._id}>
              {openId === c._id ? 'Hide the file' : 'See the file'}
            </button>
            {openId === c._id && (
              <div className="claim-file">
                <CredGauge score={c.credibility ? c.credibility.score : 0} band={c.credibility ? c.credibility.band : 'Unverified'} size={120} />
                <ul className="evidence-list">
                  {(c.evidence || []).map((ev, i) => (
                    <li key={i}>
                      <span className={`ev-stance ev-${ev.stance}`}>{ev.stance}</span>
                      <span className="ev-label">{ev.label}</span>
                      <span className="ev-type">{SOURCE_LABELS[ev.sourceType] || ev.sourceType}</span>
                    </li>
                  ))}
                  {(c.evidence || []).length === 0 && <li className="state-msg">No evidence filed yet.</li>}
                </ul>
                {canEdit && (
                  <form className="ev-form" onSubmit={(e) => { e.preventDefault(); setVerdict(c._id); }}>
                    <h4>Set a verdict</h4>
                    <div className="form-row">
                      <label>Verdict
                        <select value={verdictForm.verdict} onChange={(e) => setVerdictForm({ ...verdictForm, verdict: e.target.value })}>
                          {VERDICTS.map((v) => <option key={v} value={v}>{VERDICT_LABELS[v]}</option>)}
                        </select>
                      </label>
                    </div>
                    <label>Why — in one or two sentences
                      <textarea value={verdictForm.summary} onChange={(e) => setVerdictForm({ ...verdictForm, summary: e.target.value })} rows={2} />
                    </label>
                    <button className="btn btn-red" type="submit">Record verdict</button>
                  </form>
                )}
                {canFile && !canEdit && <p className="form-msg">Only editors record verdicts — reporters file the evidence.</p>}
              </div>
            )}
          </li>
        ))}
      </ul>

      {canEdit && (
        <form className="ev-form claim-new" onSubmit={createClaim}>
          <h2>File a new claim</h2>
          <label>Statement to check
            <textarea value={newClaim.statement} onChange={(e) => setNewClaim({ ...newClaim, statement: e.target.value })} required rows={2} placeholder="The exact claim, as stated." />
          </label>
          <div className="form-row">
            <label>Who said it?
              <input value={newClaim.speaker} onChange={(e) => setNewClaim({ ...newClaim, speaker: e.target.value })} placeholder="Name or source" />
            </label>
            <label>Topic
              <select value={newClaim.topic} onChange={(e) => setNewClaim({ ...newClaim, topic: e.target.value })}>
                {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          </div>
          <label>Context (optional)
            <input value={newClaim.context} onChange={(e) => setNewClaim({ ...newClaim, context: e.target.value })} placeholder="Where and when it was said" />
          </label>
          <button className="btn btn-red" type="submit">File the claim</button>
        </form>
      )}
      {msg && <p className="form-msg" role="status">{msg}</p>}
    </div>
  );
}
