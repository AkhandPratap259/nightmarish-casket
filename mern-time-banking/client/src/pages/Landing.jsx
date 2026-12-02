import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi, offersApi } from '../api';
import ParticleField from '../components/ParticleField.jsx';
import ScrollPath from '../components/ScrollPath.jsx';

function Sparkle({ style }) {
  return (
    <svg className="sparkle" style={style} width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
    </svg>
  );
}

export default function Landing() {
  const [community, setCommunity] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    dashboardApi.community()
      .then((d) => { if (!cancelled) setCommunity(d); })
      .catch(() => { if (!cancelled) setError('Live community numbers could not be loaded — the rest of the page still works.'); });
    offersApi.list({}).then((d) => { if (!cancelled) setFeatured(d.offers.slice(0, 4)); }).catch(() => {});
    const onUpdate = () => {
      dashboardApi.community().then((d) => { if (!cancelled) setCommunity(d); }).catch(() => {});
    };
    window.addEventListener('hive:update', onUpdate);
    return () => { cancelled = true; window.removeEventListener('hive:update', onUpdate); };
  }, []);

  const stats = community ? [
    { value: community.members, label: 'members in the hive' },
    { value: community.hoursExchanged, label: 'hours exchanged so far' },
    { value: community.openOffers, label: 'open offers right now' },
    { value: community.creditsInCirculation, label: 'credits in circulation' }
  ] : [];

  const topOffer = featured[0];
  const recent = community?.recent?.[0];

  return (
    <div>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">✦ A neighbourhood time bank</span>
            <h1>
              Give an hour.<br />
              Get an hour.<br />
              <span className="chrome-word">That&rsquo;s the whole economy.</span>
            </h1>
            <p className="lede">
              HourHive swaps skills by the hour — a guitar lesson for a leaky tap,
              garden help for a home-cooked tiffin. Earn credits for helping,
              spend them when you need a hand. No money changes hands. Time does.
            </p>
            <div className="hero-cta">
              <Link className="btn btn-primary" to="/offers">Browse offers</Link>
              <Link className="btn btn-lime" to="/requests">Ask for help</Link>
              <Link className="btn btn-ghost" to="/register">Join the hive →</Link>
            </div>
            {community && (
              <div className="hero-stats" aria-label="Community at a glance">
                {stats.map((s) => (
                  <div className="stat" key={s.label}>
                    <b>{s.value}</b>
                    <span>{s.label}</span>
                  </div>
                ))}
              </div>
            )}
            {error && <p className="banner banner-error" role="alert">{error}</p>}
          </div>
          <div className="hero-visual" aria-label="Live hive: each bubble is a member, sized by their credit balance">
            <ParticleField members={community?.membersForField || []} />
            <Sparkle style={{ top: '2%', left: '8%' }} />
            <Sparkle style={{ bottom: '4%', right: '18%', animationDelay: '-1.2s' }} />
            {topOffer && (
              <div className="bubble-card">
                <b>{topOffer.title}</b>
                <span>{topOffer.provider?.name} · {topOffer.hoursAvailable}h left · {topOffer.category}</span>
              </div>
            )}
            {recent && (
              <div className="bubble-card">
                <b>{recent.hours}h exchanged ✓</b>
                <span>{recent.provider?.name} helped {recent.requester?.name} · {recent.offer?.title || recent.request?.title}</span>
              </div>
            )}
            <div className="bubble-card">
              <b>3 welcome credits</b>
              <span>Every new member starts with 3 hours in the bank</span>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          <span>Gardening ✦ Tutoring ✦ Cooking ✦ Repairs ✦ Coding ✦ Music ✦ Language ✦ Crafts ✦ Fitness ✦ Writing ✦ Childcare ✦ Errands ✦&nbsp;</span>
          <span>Gardening ✦ Tutoring ✦ Cooking ✦ Repairs ✦ Coding ✦ Music ✦ Language ✦ Crafts ✦ Fitness ✦ Writing ✦ Childcare ✦ Errands ✦&nbsp;</span>
        </div>
      </div>

      <div className="wrap">
        <section className="spread" aria-label="Featured offers">
          <div className="spread-lede">
            <span className="eyebrow">Fresh from the hive</span>
            <h2>Skills your neighbours are offering this week</h2>
            <p className="lede">
              Every offer lists real hours from a real neighbour. Book it, confirm it,
              and your credits are held in escrow until the help is done — nobody
              pays for a promise, only for finished help.
            </p>
            <Link className="btn btn-dark" to="/offers">See all offers →</Link>
          </div>
          <div className="spread-cards">
            {featured.length === 0 && (
              <div className="skeleton" aria-label="Loading offers" />
            )}
            {featured.map((o) => (
              <article className="card offer-card" key={o._id}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className="chip chip-pink">{o.category}</span>
                  <span className="chip">{o.locationType}</span>
                  {o.neighbourhood && <span className="chip chip-plain">{o.neighbourhood}</span>}
                </div>
                <h3 style={{ marginTop: 10 }}>{o.title}</h3>
                <p className="grow" style={{ color: 'var(--ink-soft)' }}>{o.description}</p>
                <div className="provider-line">
                  <span className="avatar" aria-hidden="true">{(o.provider?.name || '?')[0]}</span>
                  <div>
                    <b>{o.provider?.name}</b>
                    {o.provider?.ratingCount > 0 && (
                      <span className="stars" aria-label={`Rated ${o.provider.ratingAvg} out of 5`}>
                        {'★'.repeat(Math.round(o.provider.ratingAvg))} {o.provider.ratingAvg.toFixed(1)}
                      </span>
                    )}
                  </div>
                  <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                    {o.hoursAvailable}h left
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="how" aria-label="How HourHive works">
          <h2>Three steps, zero rupees</h2>
          <p className="how-sub">Follow the line — it draws itself as you scroll.</p>
          <ScrollPath />
          <div className="how-steps">
            <article className="card step-card">
              <span className="step-num">1</span>
              <h3>Offer a skill, or ask for one</h3>
              <p>Post what you can do or what you need, with the hours it takes. Everyone starts with 3 welcome credits.</p>
            </article>
            <article className="card step-card">
              <span className="step-num">2</span>
              <h3>Match &amp; confirm</h3>
              <p>The match engine scores every open offer for a request and shows its working. Confirm, and the credits are held in escrow — not spent, just reserved.</p>
            </article>
            <article className="card step-card">
              <span className="step-num">3</span>
              <h3>Help happens, credits move</h3>
              <p>Mark the exchange complete and the held hours land in the helper&rsquo;s balance, with a ledger entry both sides can see. Then rate each other.</p>
            </article>
          </div>
        </section>

        {community && community.topSkills?.length > 0 && (
          <section className="card chart-card" aria-label="Most offered skills" style={{ marginBottom: 40 }}>
            <h2 style={{ fontSize: '1.5rem' }}>What the hive offers most</h2>
            <p className="lede">Live counts from open offers — not a stock chart.</p>
            <div className="skill-bars">
              {community.topSkills.map((s) => {
                const max = Math.max(...community.topSkills.map((x) => x.offers));
                return (
                  <div className="skill-bar" key={s.category}>
                    <span>{s.category}</span>
                    <div className="skill-track" role="img" aria-label={`${s.category}: ${s.offers} open offers`}>
                      <div className="skill-fill" style={{ width: `${(s.offers / max) * 100}%` }} />
                    </div>
                    <span style={{ textAlign: 'right' }}>{s.offers} · {s.hours}h</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
