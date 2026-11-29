import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';

export default function RequestDetail() {
  const { id } = useParams();
  const [match, setMatch] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/requests/${id}/match`).then(setMatch).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <><h1 style={{ marginTop: 28 }}>Request not found</h1><p className="error-text">{error}</p><Link to="/requests">Back to requests</Link></>;
  if (!match) return <p className="muted" style={{ marginTop: 28 }}>Loading match…</p>;

  const r = match.request;
  return (
    <>
      <h1 style={{ marginTop: 28 }}>{r.bloodGroup} needed in {r.city}</h1>
      <p className="muted">{r.hospitalName} · {r.unitsFulfilled}/{r.unitsNeeded} units · {r.urgency} · needed by {new Date(r.neededBy).toLocaleDateString('en-GB')}</p>
      <div className="bento">
        <section className="panel span-3" aria-labelledby="compat-title">
          <h2 id="compat-title" style={{ fontSize: '1.4rem' }}>Compatible donor groups</h2>
          <p>Only these groups can give to <strong>{r.bloodGroup}</strong> (ABO/Rh rules, computed on the server):</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {match.compatibleDonorGroups.map((g) => <span key={g} className="group-chip" style={{ background: '#12a594' }}>{g}</span>)}
          </div>
        </section>
        <section className="panel span-3" aria-labelledby="eligible-title">
          <h2 id="eligible-title" style={{ fontSize: '1.4rem' }}>Eligible donors in {r.city} ({match.eligibleCount})</h2>
          {match.eligible.length === 0 ? <p className="muted">No eligible donors in this city right now.</p> : (
            <ul>
              {match.eligible.map((d) => (
                <li key={d._id}>{d.name} — {d.bloodGroup} · eligible, last donation {d.lastDonationDate ? new Date(d.lastDonationDate).toLocaleDateString('en-GB') : 'never'}</li>
              ))}
            </ul>
          )}
          {match.ineligible.length > 0 && (
            <details>
              <summary style={{ cursor: 'pointer', minHeight: 44 }}>Why {match.ineligible.length} nearby donor(s) are not listed</summary>
              <ul>
                {match.ineligible.map((d) => <li key={d._id}>{d.name} — {d.eligibility.reasons.join('; ')}</li>)}
              </ul>
            </details>
          )}
        </section>
      </div>
      <Link className="btn btn-ghost" to="/requests">← Back to requests</Link>
    </>
  );
}
