import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { stationsApi, dashboardApi, episodesApi, showsApi } from '../api';

export default function Dashboard() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState(params.get('station') || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [epForm, setEpForm] = useState({ show: '', airedAt: '', durationMin: 60, notes: '', listenerCount: '' });
  const [epNotice, setEpNotice] = useState('');
  const [epError, setEpError] = useState('');
  const [shows, setShows] = useState([]);

  useEffect(() => {
    stationsApi.list().then((sts) => {
      setStations(sts);
      if (!stationId && sts.length) setStationId(sts[0]._id);
    }).catch((err) => setError(err.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!stationId) return;
    setLoading(true);
    setParams({ station: stationId }, { replace: true });
    dashboardApi.station(stationId)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    showsApi.schedule(stationId)
      .then((days) => {
        const all = days.flatMap((d) => d.shows);
        setShows(all);
        if (all.length) setEpForm((f) => ({ ...f, show: all[0]._id }));
      })
      .catch(() => {});
  }, [stationId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function logEpisode(e) {
    e.preventDefault();
    setEpError(''); setEpNotice('');
    try {
      await episodesApi.create({
        show: epForm.show,
        airedAt: epForm.airedAt ? new Date(epForm.airedAt).toISOString() : new Date().toISOString(),
        durationMin: Number(epForm.durationMin),
        notes: epForm.notes,
        listenerCount: epForm.listenerCount === '' ? undefined : Number(epForm.listenerCount)
      });
      setEpNotice('Episode logged to the archive.');
      const d = await dashboardApi.station(stationId);
      setData(d);
    } catch (err) { setEpError(err.message); }
  }

  if (!user || (user.role !== 'manager' && user.role !== 'presenter')) {
    return (
      <div className="page page-in">
        <h1>Dashboard</h1>
        <p className="alert alert-error" role="alert">Only managers and presenters can open the dashboard. Sign in with a manager or presenter account.</p>
        <p><Link className="btn btn-ghost" to="/login">Sign in</Link></p>
      </div>
    );
  }

  const maxHour = data ? Math.max(1, ...data.requestsByHour) : 1;
  const maxGenre = data && data.genreMix.length ? Math.max(...data.genreMix.map((g) => g.count)) : 1;
  const maxHours = data && data.hoursByPresenter.length ? Math.max(...data.hoursByPresenter.map((p) => p.hours)) : 1;

  return (
    <div className="page page-in">
      <div className="page-head">
        <div>
          <p className="kicker">STATION DESK</p>
          <h1>Dashboard</h1>
          <p className="page-lede">Live numbers for the station, computed from real schedule and request data.</p>
        </div>
        <div className="field">
          <label htmlFor="dash-station">Station</label>
          <select id="dash-station" value={stationId} onChange={(e) => setStationId(e.target.value)}>
            {stations.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}
      {loading || !data ? (
        <p className="loading-note" role="status">Reading the logbook…</p>
      ) : (
        <>
          <div className="stat-strip" role="list">
            <div role="listitem"><dt>Shows a week</dt><dd>{data.weeklyShows}</dd></div>
            <div role="listitem"><dt>Requests</dt><dd>{data.totalRequests}</dd></div>
            <div role="listitem"><dt>In the queue</dt><dd>{data.queuedRequests}</dd></div>
            <div role="listitem"><dt>Songs played</dt><dd>{data.playedRequests}</dd></div>
            <div role="listitem"><dt>Votes cast</dt><dd>{data.totalVotes}</dd></div>
            <div role="listitem"><dt>Episodes logged</dt><dd>{data.episodesLogged}</dd></div>
          </div>

          <div className="dash-grid">
            <section className="dash-panel" aria-labelledby="hours-heading">
              <h2 id="hours-heading">Hours on air per presenter</h2>
              {data.hoursByPresenter.length === 0 ? <p className="empty-note">No shows scheduled yet.</p> : (
                <ul className="bar-list">
                  {data.hoursByPresenter.map((p) => (
                    <li key={p.name}>
                      <span className="bar-label">{p.name}</span>
                      <span className="bar-track"><span className="bar-fill" style={{ width: `${(p.hours / maxHours) * 100}%` }} /></span>
                      <span className="bar-value">{p.hours} h/wk</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="dash-panel" aria-labelledby="genre-heading">
              <h2 id="genre-heading">Request genre mix</h2>
              {data.genreMix.length === 0 ? <p className="empty-note">No requests yet.</p> : (
                <ul className="bar-list">
                  {data.genreMix.map((g) => (
                    <li key={g.genre}>
                      <span className="bar-label">{g.genre}</span>
                      <span className="bar-track"><span className="bar-fill bar-fill-amber" style={{ width: `${(g.count / maxGenre) * 100}%` }} /></span>
                      <span className="bar-value">{g.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="dash-panel" aria-labelledby="busy-heading">
            <h2 id="busy-heading">When listeners request — requests by hour</h2>
            <div className="hour-strip" role="img" aria-label={`Requests by hour. Busiest hour: ${data.requestsByHour.indexOf(Math.max(...data.requestsByHour))}:00 with ${Math.max(...data.requestsByHour)} requests.`}>
              {data.requestsByHour.map((n, h) => (
                <div key={h} className="hour-cell" title={`${String(h).padStart(2, '0')}:00 — ${n} request${n === 1 ? '' : 's'}`}>
                  <span className="hour-bar" style={{ height: `${Math.max(4, (n / maxHour) * 100)}%` }} />
                  <span className="hour-label">{h % 6 === 0 ? String(h).padStart(2, '0') : ''}</span>
                </div>
              ))}
            </div>
            <p className="hint">Bars are drawn from real request timestamps — the tallest bar is the station’s busiest hour.</p>
          </section>

          <section className="dash-panel" aria-labelledby="ep-heading">
            <h2 id="ep-heading">Log an episode</h2>
            <p>After a show airs, record what went out. It joins the station’s archive.</p>
            {epError && <p className="alert alert-error" role="alert">{epError}</p>}
            {epNotice && <p className="alert alert-ok" role="status">{epNotice}</p>}
            <form className="panel-form" onSubmit={logEpisode}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="ep-show">Show</label>
                  <select id="ep-show" value={epForm.show} onChange={(e) => setEpForm({ ...epForm, show: e.target.value })} required>
                    {shows.map((s) => <option key={s._id} value={s._id}>{s.title} — {s.presenterName}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="ep-date">Aired at</label>
                  <input id="ep-date" type="datetime-local" value={epForm.airedAt} onChange={(e) => setEpForm({ ...epForm, airedAt: e.target.value })} required />
                </div>
                <div className="field">
                  <label htmlFor="ep-dur">Duration (minutes)</label>
                  <input id="ep-dur" type="number" min="1" value={epForm.durationMin} onChange={(e) => setEpForm({ ...epForm, durationMin: e.target.value })} required />
                </div>
                <div className="field">
                  <label htmlFor="ep-listeners">Listeners <span className="optional">(optional)</span></label>
                  <input id="ep-listeners" type="number" min="0" value={epForm.listenerCount} onChange={(e) => setEpForm({ ...epForm, listenerCount: e.target.value })} placeholder="Leave blank if unknown" />
                </div>
                <div className="field field-wide">
                  <label htmlFor="ep-notes">Notes</label>
                  <input id="ep-notes" value={epForm.notes} onChange={(e) => setEpForm({ ...epForm, notes: e.target.value })} maxLength={1000} placeholder="What happened on air?" />
                </div>
              </div>
              <button className="btn btn-solid" type="submit">Log episode</button>
            </form>
          </section>

          {data.recentEpisodes.length > 0 && (
            <section className="dash-panel" aria-labelledby="recent-heading">
              <h2 id="recent-heading">Recent episodes</h2>
              <ul className="episode-list">
                {data.recentEpisodes.map((ep) => (
                  <li key={ep._id} className="episode-item">
                    <span className="episode-date">{new Date(ep.airedAt).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    <div>
                      <strong>{ep.showTitle}</strong> — {ep.presenterName} · {ep.durationMin} min
                      {ep.listenerCount != null && ` · ${ep.listenerCount} listeners`}
                      {ep.notes && <p className="episode-notes">{ep.notes}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
