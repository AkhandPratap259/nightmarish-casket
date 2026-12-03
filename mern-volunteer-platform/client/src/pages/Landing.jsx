import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { impactApi, opportunitiesApi, CAUSE_COLOURS } from '../api';
import CommunityTree from '../components/CommunityTree.jsx';
import TiltCard from '../components/TiltCard.jsx';
import Reveal from '../components/Reveal.jsx';
import OpportunityArt from '../components/OpportunityArt.jsx';

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function Landing() {
  const [community, setCommunity] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([impactApi.community(), opportunitiesApi.list({ sort: 'most-needed' })])
      .then(([c, opps]) => {
        if (!alive) return;
        setCommunity(c);
        setFeatured(opps.slice(0, 3));
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  return (
    <div className="wrap">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">Community volunteering, grown locally</p>
          <h1 id="hero-title">Show up.<br />Grow something<br /><em>kind.</em></h1>
          <p className="lede">
            Kindred matches neighbours with real volunteering shifts — park
            restorations, community kitchens, reading rooms and shelter walks.
            Every hour is verified by an organiser, so the impact you see is
            the impact that happened.
          </p>
          <div className="hero-actions">
            <Link className="btn" to="/opportunities">Find a shift</Link>
            <Link className="btn ghost" to="/register">Become a volunteer</Link>
          </div>
          <div className="hero-stats" aria-label="Community totals">
            <div><b>{loading ? '—' : community?.volunteers ?? 0}</b><span>volunteers</span></div>
            <div><b>{loading ? '—' : community?.hoursTotal ?? 0}h</b><span>verified hours</span></div>
            <div><b>{loading ? '—' : community?.shiftsCompleted ?? 0}</b><span>shifts completed</span></div>
          </div>
        </div>
        <div className="hero-tree-card">
          <CommunityTree hoursByCause={community?.hoursByCause || []} />
          <div className="caption">
            <span className="small"><strong>The community tree</strong></span>
            <span className="small muted">Leaves grow from verified hours</span>
          </div>
          <div className="chip-row" style={{ marginTop: 12 }} aria-label="Verified hours by cause">
            {(community?.hoursByCause || []).map((c) => (
              <span className="pill" key={c.cause}>
                <span
                  aria-hidden="true"
                  style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: c.colour, marginRight: 6 }}
                />
                {c.cause} · {c.hours}h
              </span>
            ))}
          </div>
        </div>
      </section>

      <Reveal>
        <section aria-labelledby="causes-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Six causes, one neighbourhood</p>
              <h2 id="causes-title">Where help is needed</h2>
            </div>
            <Link className="btn ghost" to="/opportunities">See all opportunities</Link>
          </div>
          <div className="bento">
            {(community?.hoursByCause || []).slice(0, 6).map((c, i) => (
              <div key={c.cause} className={`bento-tile ${i === 0 ? 'wide' : i === 1 ? 'tall' : 'third'}`}>
                <span className="cause-tag" style={{ background: c.colour }}>{c.cause}</span>
                <span className="num" style={{ marginTop: 12 }}>{c.hours}h</span>
                <p className="muted" style={{ marginBottom: 0 }}>
                  {c.entries} verified shift{c.entries === 1 ? '' : 's'} so far in this cause.
                </p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section aria-labelledby="needed-title">
          <p className="eyebrow">Most needed right now</p>
          <h2 id="needed-title">Shifts that need you first</h2>
          {loading ? (
            <div className="state-box" role="status"><div className="spinner" aria-hidden="true" /><p>Loading opportunities…</p></div>
          ) : featured.length === 0 ? (
            <div className="state-box"><p>No opportunities yet — be the first to start one.</p></div>
          ) : (
            <div className="opp-grid">
              {featured.map((opp) => (
                <TiltCard key={opp._id}>
                  <Link className="opp-card" to={`/opportunities/${opp._id}`}>
                    <div className="opp-art"><OpportunityArt hue={opp.hue} cause={opp.cause} /></div>
                    <div className="opp-body tilt-layer">
                      <span className="cause-tag" style={{ background: CAUSE_COLOURS[opp.cause], alignSelf: 'flex-start' }}>{opp.cause}</span>
                      <h3>{opp.title}</h3>
                      <p className="muted small" style={{ marginBottom: 0 }}>{opp.location}</p>
                      <div className="opp-foot">
                        <span className="seats">{opp.openSeats} open seat{opp.openSeats === 1 ? '' : 's'}</span>
                        <span className="small">{opp.nextShift ? fmtDate(opp.nextShift.startsAt) : 'No upcoming shift'}</span>
                      </div>
                    </div>
                  </Link>
                </TiltCard>
              ))}
            </div>
          )}
        </section>
      </Reveal>

      <Reveal>
        <section className="section" aria-labelledby="how-title">
          <p className="eyebrow">How Kindred works</p>
          <h2 id="how-title">Three steps to a verified hour</h2>
          <div className="bento">
            <div className="bento-tile third">
              <span className="num">1</span>
              <h3>Find your fit</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                Every shift shows an honest match score — skills, distance and
                your attendance record, factor by factor. No black box.
              </p>
            </div>
            <div className="bento-tile third">
              <span className="num">2</span>
              <h3>Show up</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                Sign up in one tap. If a shift is full you join the waitlist
                and are promoted automatically when a seat frees up.
              </p>
            </div>
            <div className="bento-tile third">
              <span className="num">3</span>
              <h3>Get verified</h3>
              <p className="muted" style={{ marginBottom: 0 }}>
                The organiser confirms attendance and your hours land in your
                impact ledger — earned, not claimed.
              </p>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
