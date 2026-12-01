import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { stationsApi, showsApi, requestsApi, episodesApi, onAirApi } from '../api';
import OnAirDial from '../components/OnAirDial';
import RequestQueue from '../components/RequestQueue';
import ShowRail from '../components/ShowRail';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function fmt(min) {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

function toMin(value) {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

export default function StationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [station, setStation] = useState(null);
  const [days, setDays] = useState([]);
  const [onAir, setOnAir] = useState(null);
  const [queue, setQueue] = useState([]);
  const [played, setPlayed] = useState([]);
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showError, setShowError] = useState('');
  const [form, setForm] = useState({ title: '', dayOfWeek: 1, start: '08:00', end: '10:00', genre: 'Morning talk', description: '' });
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(new Date());
  const [activeDay, setActiveDay] = useState(new Date().getDay());

  const canPresent = user && (user.role === 'manager' || user.role === 'presenter');

  const loadQueue = useCallback(() => {
    requestsApi.queue(id)
      .then(({ queued, played }) => { setQueue(queued); setPlayed(played); })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      stationsApi.get(id),
      showsApi.schedule(id),
      onAirApi.station(id),
      episodesApi.list(id)
    ])
      .then(([st, dys, live, eps]) => {
        if (!alive) return;
        setStation(st);
        setDays(dys);
        setOnAir(live);
        setEpisodes(eps);
      })
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    loadQueue();
    return () => { alive = false; };
  }, [id, loadQueue]);

  async function createShow(e) {
    e.preventDefault();
    setShowError(''); setBusy(true);
    try {
      await showsApi.create({
        station: id,
        title: form.title,
        dayOfWeek: Number(form.dayOfWeek),
        startMin: toMin(form.start),
        endMin: toMin(form.end),
        genre: form.genre,
        description: form.description
      });
      setShowForm(false);
      setForm({ title: '', dayOfWeek: 1, start: '08:00', end: '10:00', genre: 'Morning talk', description: '' });
      const dys = await showsApi.schedule(id);
      setDays(dys);
      const live = await onAirApi.station(id);
      setOnAir(live);
    } catch (err) { setShowError(err.message); }
    finally { setBusy(false); }
  }

  async function removeShow(showId) {
    if (!window.confirm('Remove this show from the schedule?')) return;
    try {
      await showsApi.remove(showId);
      const dys = await showsApi.schedule(id);
      setDays(dys);
    } catch (err) { setError(err.message); }
  }

  if (loading) return <div className="page page-in"><p className="loading-note" role="status">Tuning the dial…</p></div>;
  if (error || !station) return <div className="page page-in"><p className="alert alert-error" role="alert">{error || 'Station not found.'}</p></div>;

  const todaySlots = (days[now.getDay()]?.shows || []).map((s) => ({
    ...s, startLabel: fmt(s.startMin), endLabel: fmt(s.endMin), colour: station.colour
  }));
  const dayShows = days[activeDay]?.shows || [];
  const railShows = dayShows.map((s) => ({
    ...s, slot: `${fmt(s.startMin)}–${fmt(s.endMin)}`, dayName: DAY_NAMES[s.dayOfWeek]
  }));

  return (
    <div className="page page-in">
      <div className="station-hero">
        <div>
          <p className="kicker">{station.callSign} · {station.city}</p>
          <h1>{station.name}</h1>
          <p className="page-lede">{station.tagline}</p>
          <p className="station-freq-big" style={{ '--st-colour': station.colour }}>{station.frequency} · {station.format}</p>
          {onAir?.current ? (
            <p className="onair-now" role="status">
              ● ON AIR NOW — <strong>{onAir.current.title}</strong> with {onAir.current.presenterName} · {onAir.current.minutesLeft} min left
            </p>
          ) : (
            <p className="onair-next" role="status">
              {onAir?.next ? `Next up: ${onAir.next.title} — ${onAir.next.dayName} ${onAir.next.slot}` : 'Nothing scheduled yet.'}
            </p>
          )}
        </div>
        <div className="station-dial">
          <OnAirDial slots={todaySlots} now={now} size={280} label={DAY_NAMES[now.getDay()].toUpperCase()} />
          <p className="dial-caption">Today’s programme ring — the red needle is now.</p>
        </div>
      </div>

      <section className="schedule" aria-labelledby="schedule-heading">
        <div className="section-head">
          <h2 id="schedule-heading">Weekly schedule</h2>
          <p>Pick a day. Slots that clash are refused by the server.</p>
        </div>
        <div className="day-tabs" role="tablist" aria-label="Weekday">
          {DAY_NAMES.map((d, i) => (
            <button
              key={d}
              role="tab"
              aria-selected={activeDay === i}
              className={`day-tab ${activeDay === i ? 'active' : ''}`}
              onClick={() => setActiveDay(i)}
            >
              {d.slice(0, 3)}
            </button>
          ))}
        </div>
        <ShowRail shows={railShows} emptyText={`No shows on ${DAY_NAMES[activeDay]} yet.`} />
        {canPresent && (
          <div className="schedule-actions">
            <button className="btn btn-solid" onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Close form' : '+ Schedule a show'}
            </button>
            {dayShows.map((s) => (
              <button key={s._id} className="btn btn-ghost btn-small" onClick={() => removeShow(s._id)}>
                Remove “{s.title}” {fmt(s.startMin)}
              </button>
            ))}
          </div>
        )}
        {showForm && (
          <form className="panel-form" onSubmit={createShow} aria-label="Schedule a show">
            {showError && <p className="alert alert-error" role="alert">{showError}</p>}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="sh-title">Show title</label>
                <input id="sh-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={100} />
              </div>
              <div className="field">
                <label htmlFor="sh-day">Weekday</label>
                <select id="sh-day" value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}>
                  {DAY_NAMES.map((d, i) => <option key={d} value={i}>{d}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="sh-start">Starts</label>
                <input id="sh-start" type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="sh-end">Ends</label>
                <input id="sh-end" type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="sh-genre">Genre</label>
                <input id="sh-genre" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} required maxLength={60} />
              </div>
              <div className="field field-wide">
                <label htmlFor="sh-desc">Description</label>
                <input id="sh-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={280} />
              </div>
            </div>
            <button className="btn btn-solid" type="submit" disabled={busy}>{busy ? 'Checking the slot…' : 'Schedule show'}</button>
          </form>
        )}
      </section>

      <RequestQueue stationId={id} queue={queue} played={played} onChanged={loadQueue} canPresent={canPresent} />

      <section className="episodes" aria-labelledby="episodes-heading">
        <div className="section-head">
          <h2 id="episodes-heading">Episode archive</h2>
          <p>What actually went out, logged by the presenter after each broadcast.</p>
        </div>
        {episodes.length === 0 ? (
          <p className="empty-note">No episodes logged yet.</p>
        ) : (
          <ul className="episode-list">
            {episodes.map((ep) => (
              <li key={ep._id} className="episode-item">
                <span className="episode-date">
                  {new Date(ep.airedAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                <div>
                  <strong>{ep.showTitle}</strong> — {ep.presenterName} · {ep.durationMin} min
                  {ep.listenerCount != null && ` · ${ep.listenerCount} listeners`}
                  {ep.notes && <p className="episode-notes">{ep.notes}</p>}
                  {ep.playedRequests?.length > 0 && (
                    <p className="episode-played">Played: {ep.playedRequests.map((p) => `${p.title} — ${p.artist}`).join(' · ')}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {canPresent && (
          <p className="hint">Presenters log episodes from the dashboard after a show airs.</p>
        )}
      </section>

      {canPresent && (
        <p><Link className="btn btn-ghost" to={`/dashboard?station=${id}`}>Open the station dashboard →</Link></p>
      )}
    </div>
  );
}
