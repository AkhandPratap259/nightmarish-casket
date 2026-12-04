import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, followsApi, authApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatRupees, formatTime } from '../api';

const PALETTE = ['var(--peach)', 'var(--mint)', 'var(--sky)', 'var(--lilac)', 'var(--clay-4)'];

export default function Followed() {
  const { user } = useAuth();
  const [follows, setFollows] = useState([]);
  const [feed, setFeed] = useState([]);
  const [musicians, setMusicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function load() {
    Promise.all([
      followsApi.mine(),
      dashboardApi.followed(),
      authApi.musicians()
    ])
      .then(([f, fd, m]) => {
        setFollows(f);
        setFeed(fd.gigs || []);
        setMusicians(m);
        setLoading(false);
      })
      .catch((e) => { setError(e.message); setLoading(false); });
  }

  useEffect(load, []);

  useEffect(() => {
    function refresh() { load(); }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function unfollow(f) {
    try {
      await followsApi.unfollow(f.id);
      setNotice(`Unfollowed ${f.name}.`);
      load();
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function followMusician(m) {
    try {
      await followsApi.follow('musician', m.id);
      setNotice(`Following ${m.actName || m.name}.`);
      load();
    } catch (e) {
      setNotice(e.message);
    }
  }

  if (!user) return <div className="page"><div className="wrap"><p className="alert info">Sign in to follow acts and venues.</p><Link className="btn primary" to="/login">Sign in</Link></div></div>;

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="kicker">Your bill · Followed</span>
          <h1>Followed</h1>
          <p className="lede">The acts and venues you follow, and the gigs they have coming up. Follow a musician or a venue from any gig card.</p>
        </div>
        {notice && <p className="alert info" role="status">{notice}</p>}
        {loading && <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Loading your follows…</p>}
        {error && <p className="alert error" role="alert">{error}</p>}
        {!loading && !error && (
          <>
            <section className="panels" aria-label="Followed acts and venues">
              <div className="panel clay">
                <p className="panel-title"><span className="dot" />Following ({follows.length})</p>
                {follows.length === 0 && <p>You are not following anyone yet — follow a venue from a gig card, or an act below.</p>}
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {follows.map((f) => (
                    <li key={f.id} className="person-row">
                      <span className="avatar-disc" style={{ background: 'var(--yellow)' }} aria-hidden="true">{(f.name || '?')[0]}</span>
                      <span className="who"><b>{f.name}</b><span>{f.targetType} · {f.detail} · {f.city}</span></span>
                      <button type="button" className="btn small ghost" style={{ marginLeft: 'auto' }} onClick={() => unfollow(f)}>Unfollow</button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="panel clay mint">
                <p className="panel-title"><span className="dot" />Coming up from your follows</p>
                {feed.length === 0 && <p>No upcoming gigs from your follows yet.</p>}
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {feed.map((g) => (
                    <li key={g.id} style={{ borderBottom: '2px solid rgba(20,33,61,.15)', padding: '10px 0' }}>
                      <Link to={`/gigs/${g.id}`} style={{ fontWeight: 800, color: 'var(--ink)', textDecoration: 'none' }}>{g.title}</Link>
                      <br /><span className="gig-meta">{formatDate(g.date)} · {formatTime(g.startMin)} · {g.venue?.name} · {formatRupees(g.feeOffered)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section style={{ marginTop: '32px' }} aria-labelledby="acts-title">
              <h2 id="acts-title">Acts on GigDeck</h2>
              <div className="gig-grid">
                {musicians.map((m, i) => {
                  const isFollowing = follows.some((f) => f.targetType === 'musician' && String(f.targetId) === String(m.id));
                  return (
                    <article key={m.id} className="clay gig-card" style={{ background: PALETTE[i % PALETTE.length] }}>
                      <div className="person-row">
                        <span className="avatar-disc" style={{ background: 'var(--white)' }} aria-hidden="true">{(m.actName || m.name || '?')[0]}</span>
                        <span className="who">
                          <b style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>{m.actName || m.name}</b>
                          <span>{m.name} · {m.city}</span>
                        </span>
                      </div>
                      <p className="gig-meta">{(m.genres || []).join(' · ')}</p>
                      <p>{m.bio}</p>
                      <p className="gig-meta">Expected fee <b>{formatRupees(m.expectedFee)}</b> · usual crowd {m.typicalAudience} · rating {m.ratingAvg ? `${m.ratingAvg}/5 (${m.ratingCount} ratings)` : 'unrated yet'}</p>
                      <div className="card-foot">
                        {isFollowing
                          ? <span className="status-pill accepted">♥ Following</span>
                          : <button type="button" className="btn small primary" onClick={() => followMusician(m)}>Follow</button>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
