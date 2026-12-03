import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { opportunitiesApi, matchesApi, CAUSES, CAUSE_COLOURS } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import TiltCard from '../components/TiltCard.jsx';
import OpportunityArt from '../components/OpportunityArt.jsx';

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// D7 — FLIP reorder: when the list is filtered or re-sorted, each card
// glides from its old position to its new one instead of jumping.
function useFlip(deps) {
  const gridRef = useRef(null);
  const prevRects = useRef(new Map());
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = [...grid.querySelectorAll('[data-flip-id]')];
    cards.forEach((card) => {
      const id = card.dataset.flipId;
      const prev = prevRects.current.get(id);
      const next = card.getBoundingClientRect();
      if (prev) {
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (dx || dy) {
          card.style.transition = 'none';
          card.style.transform = `translate(${dx}px, ${dy}px)`;
          requestAnimationFrame(() => {
            card.style.transition = '';
            card.style.transform = '';
          });
        }
      }
      prevRects.current.set(id, next);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return gridRef;
}

export default function Opportunities() {
  const { user } = useAuth();
  const [opps, setOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cause, setCause] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('soonest');
  const [myScores, setMyScores] = useState({});
  const gridRef = useFlip([opps]);

  function load() {
    setLoading(true);
    opportunitiesApi.list({ cause: cause || undefined, search: search || undefined, sort })
      .then(setOpps)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cause, sort]);

  useEffect(() => {
    if (!user) return;
    matchesApi.mine()
      .then((rows) => {
        // Match scores are per shift; keep the best score per opportunity.
        const byOpp = {};
        rows.forEach((r) => {
          const oid = typeof r.shift.opportunity === 'object' ? r.shift.opportunity._id : r.shift.opportunity;
          if (oid) byOpp[oid] = Math.max(byOpp[oid] || 0, r.score);
        });
        setMyScores(byOpp);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const onRefresh = () => load();
    window.addEventListener('kindred:refresh', onRefresh);
    return () => window.removeEventListener('kindred:refresh', onRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cause, sort]);

  function onSearch(e) {
    e.preventDefault();
    load();
  }

  return (
    <div className="wrap">
      <section className="section" aria-labelledby="opps-title">
        <p className="eyebrow">Open opportunities</p>
        <h1 id="opps-title" style={{ fontSize: 'clamp(2.2rem, 5vw, 3.4rem)' }}>Find your shift</h1>
        <p className="lede" style={{ maxWidth: '60ch' }}>
          Every opportunity lists its open seats live. Sort by “most needed”
          to see the shifts closest to going unstaffed first.
        </p>

        <form className="toolbar" onSubmit={onSearch} role="search">
          <input
            type="search"
            aria-label="Search opportunities"
            placeholder="Search by name, place or keyword…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select aria-label="Filter by cause" value={cause} onChange={(e) => setCause(e.target.value)}>
            <option value="">All causes</option>
            {CAUSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select aria-label="Sort opportunities" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="soonest">Soonest first</option>
            <option value="most-needed">Most needed first</option>
            <option value="newest">Newest first</option>
          </select>
          <button className="btn small" type="submit">Search</button>
        </form>

        <div aria-live="polite">
          {error && <div className="alert error" role="alert">{error}</div>}
          {loading ? (
            <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading opportunities…</p></div>
          ) : opps.length === 0 ? (
            <div className="state-box">
              <h2>No opportunities match</h2>
              <p>Try a different cause or search — or start an opportunity of your own.</p>
              <Link className="btn" to="/organiser">Start an opportunity</Link>
            </div>
          ) : (
            <div className="opp-grid" ref={gridRef}>
              {opps.map((opp) => (
                <div key={opp._id} data-flip-id={opp._id} className="flip-move">
                  <TiltCard>
                    <Link className="opp-card" to={`/opportunities/${opp._id}`}>
                      <div className="opp-art"><OpportunityArt hue={opp.hue} cause={opp.cause} /></div>
                      <div className="opp-body tilt-layer">
                        <span className="cause-tag" style={{ background: CAUSE_COLOURS[opp.cause], alignSelf: 'flex-start' }}>{opp.cause}</span>
                        <h3>{opp.title}</h3>
                        <p className="muted small" style={{ marginBottom: 0 }}>
                          {opp.location} · {opp.organiser?.name || 'Kindred organiser'}
                        </p>
                        <div className="opp-meta">
                          {opp.skillsNeeded.map((s) => <span className="pill" key={s}>{s}</span>)}
                        </div>
                        <div className="opp-foot">
                          <span className={`seats${opp.openSeats === 0 ? ' full' : ''}`}>
                            {opp.openSeats === 0 ? 'Fully staffed' : `${opp.openSeats} open seat${opp.openSeats === 1 ? '' : 's'}`}
                          </span>
                          <span className="small">
                            {user && myScores[opp._id] !== undefined
                              ? `Your match ${myScores[opp._id]}`
                              : opp.nextShift ? fmtDate(opp.nextShift.startsAt) : 'No upcoming shift'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </TiltCard>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
