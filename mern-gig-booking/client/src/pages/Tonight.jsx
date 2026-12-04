import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../api';
import GigDensityChart from '../components/GigDensityChart.jsx';
import Reveal from '../components/Reveal.jsx';
import { formatDate, formatRupees, formatTime } from '../api';

export default function Tonight() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    dashboardApi.tonight()
      .then((d) => { setData(d); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }

  useEffect(load, []);

  useEffect(() => {
    function refresh() { load(); }
    window.addEventListener('gigdeck:refresh', refresh);
    return () => window.removeEventListener('gigdeck:refresh', refresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page">
      <div className="wrap">
        <div className="page-head">
          <span className="kicker">Live board · Command centre</span>
          <h1>Tonight</h1>
          <p className="lede">Every gig happening today, in start-time order — plus tomorrow&rsquo;s line-up and the week&rsquo;s density. The board updates live when a venue posts a slot.</p>
        </div>
        {loading && <p className="loading"><span className="eq" aria-hidden="true"><i /><i /><i /></span>Checking the board…</p>}
        {error && <p className="alert error" role="alert">{error}</p>}
        {data && (
          <>
            <section className="panels" aria-label="Tonight and tomorrow">
              <div className="panel clay">
                <p className="panel-title"><span className="dot" />Tonight · {formatDate(data.date)}</p>
                {data.tonight.length === 0 && <p>No gigs tonight — check tomorrow&rsquo;s line-up or browse the deck.</p>}
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {data.tonight.map((g) => (
                    <li key={g.id} style={{ borderBottom: '2px solid rgba(20,33,61,.15)', padding: '12px 0', display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span>
                        <Link to={`/gigs/${g.id}`} style={{ fontWeight: 800, color: 'var(--ink)', textDecoration: 'none', fontSize: '1.05rem' }}>{g.title}</Link>
                        <br /><span className="gig-meta">{g.venue?.name} · {g.venue?.stage} · {g.city}</span>
                      </span>
                      <span style={{ textAlign: 'right' }}>
                        <b>{formatTime(g.startMin)}</b><br />
                        <span className="gig-meta">{formatRupees(g.feeOffered)} · {g.genre}</span><br />
                        <span className={`status-pill ${g.status}`}>{g.status}</span>
                        {g.bookedMusician && <><br /><span className="gig-meta">with {g.bookedMusician.actName || g.bookedMusician.name}</span></>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="panel clay sky">
                <p className="panel-title"><span className="dot" />Up next · Tomorrow</p>
                {data.upNext.length === 0 && <p>Nothing posted for tomorrow yet.</p>}
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {data.upNext.map((g) => (
                    <li key={g.id} style={{ borderBottom: '2px solid rgba(20,33,61,.15)', padding: '12px 0' }}>
                      <Link to={`/gigs/${g.id}`} style={{ fontWeight: 800, color: 'var(--ink)', textDecoration: 'none' }}>{g.title}</Link>
                      <br /><span className="gig-meta">{g.venue?.name} · {formatTime(g.startMin)} · {formatRupees(g.feeOffered)} · {g.genre} · {g.status}</span>
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: '20px' }}>
                  <h2 style={{ fontSize: '1.25rem' }}>This week&rsquo;s density</h2>
                  <GigDensityChart />
                </div>
              </div>
            </section>
            <Reveal>
              <p style={{ marginTop: '32px' }}>
                <Link className="btn primary" to="/browse">Swipe the deck for more gigs →</Link>
              </p>
            </Reveal>
          </>
        )}
      </div>
    </div>
  );
}
