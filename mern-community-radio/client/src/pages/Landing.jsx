import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { onAirApi, stationsApi, showsApi } from '../api';
import OnAirDial from '../components/OnAirDial';
import ShowRail from '../components/ShowRail';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function fmt(min) {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

// Mouse-follow trail (D18): small programme chips trail the pointer across
// the hero, then fade. Disabled for touch pointers.
function useTrail(labels) {
  const [trail, setTrail] = useState([]);
  const lastRef = useRef(0);
  const idRef = useRef(0);

  function onMove(e) {
    if (e.pointerType === 'touch') return;
    const now = performance.now();
    if (now - lastRef.current < 110) return;
    lastRef.current = now;
    const id = ++idRef.current;
    const label = labels[id % labels.length];
    const rect = e.currentTarget.getBoundingClientRect();
    setTrail((t) => [...t.slice(-7), { id, x: e.clientX - rect.left, y: e.clientY - rect.top, label }]);
    setTimeout(() => setTrail((t) => t.filter((c) => c.id !== id)), 900);
  }

  return { trail, onMove };
}

export default function Landing() {
  const [stations, setStations] = useState([]);
  const [onAir, setOnAir] = useState([]);
  const [todayShows, setTodayShows] = useState([]);
  const [storySteps, setStorySteps] = useState([]);
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());
  const stepRefs = useRef([]);

  const trailLabels = todayShows.length ? todayShows.map((s) => s.title) : ['The Morning Frequency', 'Midday Melodies', 'Nightshift Vinyl'];
  const { trail, onMove } = useTrail(trailLabels);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [sts, live] = await Promise.all([stationsApi.list(), onAirApi.all()]);
        if (!alive) return;
        setStations(sts);
        setOnAir(live);
        if (sts.length) {
          const days = await showsApi.schedule(sts[0]._id);
          const today = days[new Date().getDay()];
          const slots = today.shows.map((s) => ({
            ...s,
            startLabel: fmt(s.startMin),
            endLabel: fmt(s.endMin),
            colour: sts[0].colour,
            slot: `${fmt(s.startMin)}–${fmt(s.endMin)}`,
            dayName: DAY_NAMES[s.dayOfWeek]
          }));
          setTodayShows(slots);
          // "A day on air": one real show per part of the day, from the
          // station's actual weekly schedule.
          const buckets = [
            { label: 'Morning', range: [300, 719] },
            { label: 'Midday', range: [720, 1019] },
            { label: 'Evening', range: [1020, 1259] },
            { label: 'Night', range: [1260, 1439] }
          ];
          const all = days.flatMap((d) => d.shows.map((s) => ({ ...s, dayName: DAY_NAMES[d.dayOfWeek] })));
          const steps = buckets
            .map((b) => {
              const inBucket = all.filter((s) => s.startMin >= b.range[0] && s.startMin <= b.range[1]);
              if (!inBucket.length) return null;
              const pick = inBucket.sort((a, c) => a.startMin - c.startMin)[0];
              return { label: b.label, ...pick, slot: `${fmt(pick.startMin)}–${fmt(pick.endMin)}` };
            })
            .filter(Boolean);
          setStorySteps(steps);
        }
      } catch (err) {
        if (alive) setError(err.message);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveStep(Number(e.target.dataset.step));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    stepRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [storySteps]);

  const liveNow = onAir.find((r) => r.current);

  return (
    <div className="page page-in">
      {/* HERO — terminal console + live dial */}
      <section className="hero" onPointerMove={onMove} aria-labelledby="hero-heading">
        <div className="hero-trail" aria-hidden="true">
          {trail.map((c) => (
            <span key={c.id} className="trail-chip" style={{ left: c.x, top: c.y }}>{c.label}</span>
          ))}
        </div>
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="kicker">● COMMUNITY RADIO · EST. ON THE DIAL</p>
            <h1 id="hero-heading">
              The town’s<br />
              <em>own frequency.</em>
            </h1>
            <p className="hero-lede">
              Airwave runs a community radio station end to end: the weekly
              schedule, the live on-air dial, and a request line where
              listeners vote the next song into the queue.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-solid" to="/stations">Find a station</Link>
              <Link className="btn btn-ghost" to="/register">Get on air</Link>
            </div>
            <dl className="hero-stats">
              <div><dt>Stations</dt><dd>{stations.length || '—'}</dd></div>
              <div><dt>On air now</dt><dd>{liveNow ? liveNow.current.title : 'Off air'}</dd></div>
              <div><dt>Shows today</dt><dd>{todayShows.length || '—'}</dd></div>
            </dl>
          </div>
          <div className="hero-dial">
            <OnAirDial
              slots={todayShows.map((s) => ({ ...s, startLabel: fmt(s.startMin), endLabel: fmt(s.endMin) }))}
              now={now}
            />
            <p className="dial-caption">
              Today’s programme ring for {stations[0]?.name || 'the station'} — the red needle is now.
            </p>
          </div>
        </div>
      </section>

      {/* HALFTONE WIRE — today's shows as a newsprint rail */}
      <section className="wire" aria-labelledby="wire-heading">
        <div className="section-head">
          <h2 id="wire-heading">Today on the wire</h2>
          <p>Every show on today, in order. Swipe the rail.</p>
        </div>
        {loading ? (
          <p className="loading-note" role="status">Tuning the dial…</p>
        ) : error ? (
          <p className="alert alert-error" role="alert">Could not load the schedule: {error}</p>
        ) : (
          <ShowRail shows={todayShows} emptyText="No shows scheduled for today — the dial is quiet." />
        )}
      </section>

      {/* SCROLL-PINNED STORY (D4) — a day on air */}
      {storySteps.length > 0 && (
        <section className="story" aria-labelledby="story-heading">
          <div className="story-sticky">
            <p className="kicker">A DAY ON AIR</p>
            <h2 id="story-heading">From first light<br />to last record.</h2>
            <p className="story-clock" aria-live="polite">
              <span className="story-clock-label">{storySteps[activeStep]?.label || ''}</span>
              <span className="story-clock-time">{storySteps[activeStep]?.slot || ''}</span>
            </p>
            <p className="story-now">
              {storySteps[activeStep] ? `${storySteps[activeStep].title} — ${storySteps[activeStep].presenterName}` : ''}
            </p>
          </div>
          <div className="story-steps">
            {storySteps.map((s, i) => (
              <article
                key={`${s._id}-${i}`}
                ref={(el) => { stepRefs.current[i] = el; }}
                data-step={i}
                className={`story-step ${i === activeStep ? 'active' : ''}`}
              >
                <p className="story-step-time">{s.slot} · {s.dayName}</p>
                <h3>{s.title}</h3>
                <p className="story-step-presenter">{s.presenterName} · {s.genre}</p>
                <p>{s.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* STATIONS STRIP */}
      <section className="stations-strip" aria-labelledby="stations-heading">
        <div className="section-head">
          <h2 id="stations-heading">On the dial</h2>
          <p>{stations.length} station{stations.length === 1 ? '' : 's'} broadcasting.</p>
        </div>
        <div className="station-cards">
          {stations.map((st) => {
            const live = onAir.find((r) => String(r.station.id) === String(st._id));
            return (
              <article className="station-card" key={st._id}>
                <div className="station-freq" style={{ '--st-colour': st.colour }}>{st.frequency}</div>
                <h3>{st.name}</h3>
                <p className="station-city">{st.city} · {st.format} · {st.weeklyShows} shows a week</p>
                <p>{st.tagline}</p>
                <p className="station-live">
                  {live?.current
                    ? <>● ON AIR: <strong>{live.current.title}</strong></>
                    : live?.next
                      ? <>Next: {live.next.title} · {live.next.dayName} {live.next.slot}</>
                      : 'Schedule not published yet'}
                </p>
                <Link className="btn btn-ghost" to={`/stations/${st._id}`}>Open station →</Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS — tabloid columns */}
      <section className="how" aria-labelledby="how-heading">
        <div className="section-head">
          <h2 id="how-heading">How a station runs</h2>
        </div>
        <ol className="how-cols">
          <li>
            <span className="how-num">01</span>
            <h3>Schedule the week</h3>
            <p>Managers and presenters claim weekly slots. The server refuses any overlap and names the show already holding the slot — including overnight shows that cross midnight.</p>
          </li>
          <li>
            <span className="how-num">02</span>
            <h3>Watch the dial</h3>
            <p>The on-air engine reads the real clock against the weekly schedule and works out what is broadcasting now, what is next, and how many minutes are left.</p>
          </li>
          <li>
            <span className="how-num">03</span>
            <h3>Work the request line</h3>
            <p>Listeners request songs and vote. The queue reorders itself by votes, presenters mark songs played, and every broadcast is logged as an episode.</p>
          </li>
        </ol>
      </section>
    </div>
  );
}
