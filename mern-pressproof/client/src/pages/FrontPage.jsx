import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { storiesApi, deskApi, TOPICS } from '../api';
import WireCanvas from '../components/WireCanvas';
import { StoryCard } from '../components/StoryCard';

const API = import.meta.env.VITE_API_URL || '';

function WireFeed() {
  const [lines, setLines] = useState([]);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const socket = io(API || undefined, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => setLive(true));
    socket.on('disconnect', () => setLive(false));
    socket.on('wire', (msg) => {
      const text =
        msg.event === 'tip-received' ? `TIP IN — ${msg.title} [${msg.topic}]`
        : msg.event === 'status-change' ? `DESK — "${msg.title}" → ${msg.status.toUpperCase()}`
        : msg.event === 'correction' ? `CORRECTION — ${msg.title}`
        : msg.event === 'verdict' ? `FACT-CHECK — verdict ${msg.verdict.toUpperCase()}`
        : msg.event;
      setLines((prev) => [{ time: new Date(msg.at).toLocaleTimeString('en-GB'), text }, ...prev].slice(0, 8));
    });
    return () => socket.disconnect();
  }, []);

  return (
    <section className="wire" aria-label="Live wire feed">
      <div className="wire-head">
        <span className="wire-dot" aria-hidden="true" />
        <h2>THE WIRE</h2>
        <span className="wire-live">{live ? '● LIVE' : '○ RECONNECTING'}</span>
      </div>
      {lines.length === 0 ? (
        <p className="wire-empty">&gt; wire idle — tips and desk moves will print here as they happen.</p>
      ) : (
        <ul className="wire-lines">
          {lines.map((l, i) => (
            <li key={i}><span className="wire-time">{l.time}</span> {l.text}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function FrontPage() {
  const [stories, setStories] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [topic, setTopic] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [list, stats] = await Promise.all([
          storiesApi.list({ status: 'published' }),
          deskApi.analytics().catch(() => null)
        ]);
        if (!cancelled) {
          setStories(list);
          setAnalytics(stats);
        }
      } catch (e) {
        if (!cancelled) setError(e.message || 'Could not load the front page');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => stories.filter((s) => {
    if (topic && s.topic !== topic) return false;
    if (query) {
      const hay = `${s.title} ${s.summary}`.toLowerCase();
      if (!hay.includes(query.toLowerCase())) return false;
    }
    return true;
  }), [stories, topic, query]);

  const lead = filtered.slice(0, 3);
  const rest = filtered.slice(3);
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="front">
      <header className="masthead">
        <div className="masthead-top">
          <span>{today}</span>
          <span>EST. 2026 · EVERY DESK MOVE IN THE OPEN</span>
          <span>PRICE: FREE</span>
        </div>
        <h1 className="masthead-title">PRESS<span>PROOF</span></h1>
        <p className="masthead-tag">Tips in. Facts out. Every story shows its evidence.</p>
      </header>

      <section className="hero" aria-label="Wire map">
        <WireCanvas topicCounts={analytics ? analytics.topicCounts : TOPICS.map((t) => ({ topic: t, count: 0 }))} height={240} />
        <div className="hero-copy">
          <p className="kicker">THE WIRE MAP — DOT SIZE IS THE LIVE STORY COUNT PER TOPIC</p>
          <h2>Nothing is published<br />until it is <em>proved.</em></h2>
          <p>Readers tip stories. Reporters chase the evidence. Editors sign off in public. The score on every story is the maths, not a mood.</p>
          <div className="hero-cta">
            <Link className="btn btn-red" to="/tip">Send a tip</Link>
            <Link className="btn btn-ink" to="/claims">Read the fact-checks</Link>
          </div>
        </div>
      </section>

      {analytics && (
        <section className="statstrip" aria-label="Desk figures">
          <div><strong>{analytics.total}</strong><span>tips on the desk</span></div>
          <div><strong>{analytics.publishedCount}</strong><span>stories published</span></div>
          <div><strong>{analytics.medianHoursToPublish === null ? '—' : `${analytics.medianHoursToPublish}h`}</strong><span>median tip → publish</span></div>
          <div><strong>{analytics.avgCredibility === null ? '—' : `${analytics.avgCredibility}/100`}</strong><span>average credibility</span></div>
        </section>
      )}

      <div className="front-grid">
        <main className="front-main">
          <div className="filterbar" role="search">
            <label className="visually-hidden" htmlFor="q">Search stories</label>
            <input id="q" type="search" placeholder="Search the front page…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="topic-chips" role="group" aria-label="Filter by topic">
              <button className={!topic ? 'chip chip-on' : 'chip'} onClick={() => setTopic('')}>All</button>
              {TOPICS.map((t) => (
                <button key={t} className={topic === t ? 'chip chip-on' : 'chip'} onClick={() => setTopic(topic === t ? '' : t)}>{t}</button>
              ))}
            </div>
          </div>

          {loading && <p className="state-msg" role="status">Setting the type…</p>}
          {error && <p className="state-msg state-error" role="alert">{error}</p>}
          {!loading && !error && filtered.length === 0 && (
            <div className="empty-state">
              <p className="empty-big">NOTHING ON THE FRONT PAGE YET</p>
              <p>No published story matches that filter. <Link to="/tip">Send the first tip</Link> or clear the search.</p>
            </div>
          )}

          <section className="stack" aria-label="Lead stories">
            {lead.map((s, i) => (
              <div className="stack-card" key={s._id} style={{ '--i': i }}>
                <StoryCard story={s} lead />
              </div>
            ))}
          </section>

          {rest.length > 0 && (
            <section className="more-list" aria-label="More stories">
              <h2 className="section-head">MORE FROM THE FRONT PAGE</h2>
              <div className="more-grid">
                {rest.map((s) => <StoryCard key={s._id} story={s} />)}
              </div>
            </section>
          )}
        </main>
        <aside className="front-side">
          <WireFeed />
          <section className="how" aria-label="How the desk works">
            <h2>HOW A TIP BECOMES NEWS</h2>
            <ol className="pipeline">
              {['received', 'triaging', 'verifying', 'verified', 'published'].map((s, i) => (
                <li key={s}><span className="pipe-num">{i + 1}</span><span>{s}</span></li>
              ))}
            </ol>
            <p>A story that fails a check is marked <strong>debunked</strong> in public, never quietly deleted. Corrections stay on the story, with the date.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
