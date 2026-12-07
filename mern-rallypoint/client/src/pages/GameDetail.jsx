import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { gamesApi, teamsApi, fmtDate, fmtHour, sportLabel } from '../api.js';
import { useAuth } from '../App.jsx';
import DragCard from '../components/DragCard.jsx';
import BalanceGauge from '../components/BalanceGauge.jsx';
import CourtDiagram from '../components/CourtDiagram.jsx';
import MagneticButton from '../components/MagneticButton.jsx';

export default function GameDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [game, setGame] = useState(null);
  const [activeTeam, setActiveTeam] = useState('red');
  const [split, setSplit] = useState(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const load = useCallback(() => {
    gamesApi.get(id).then((g) => { setGame(g); if (!g.teams?.length) setActiveTeam('red'); }).catch(() => setError('Game not found.'));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const teamByColour = (colour) => game?.teams?.find((t) => t.colour === colour) || null;
  const active = teamByColour(activeTeam);
  const assignedIds = new Set((game?.teams || []).flatMap((t) => t.lineup.map((l) => String(l.player?._id || l.player))));
  const pool = (game?.players || []).map((p) => p.user).filter((u) => u && !assignedIds.has(String(u._id)));
  const positions = game?.positions || [];

  const createTeam = async (colour) => {
    setError(''); setOk('');
    try {
      await teamsApi.create({ game: id, name: colour === 'red' ? 'Reds' : 'Blues', colour });
      setActiveTeam(colour); load();
    } catch (err) { setError(err.message); }
  };
  const assign = async (player, position) => {
    if (!active) { setError('Create this side first, then throw players onto it.'); return; }
    setError('');
    const requiredCount = positions.filter((p) => p === position).length;
    let next = active.lineup.map((l) => ({ player: l.player._id || l.player, position: l.position }));
    next = next.filter((l) => String(l.player) !== String(player._id));
    // A position with two slots (two defenders) takes two players; a full
    // position swaps its first occupant out instead of refusing.
    if (next.filter((l) => l.position === position).length >= requiredCount) {
      next.splice(next.findIndex((l) => l.position === position), 1);
    }
    next.push({ player: player._id, position });
    try { await teamsApi.setLineup(active._id, next); setOk(`${player.name} is now ${position} for the ${active.name}.`); load(); }
    catch (err) { setError(err.message); }
  };
  const unassign = async (playerId) => {
    if (!active) return;
    const lineup = active.lineup.filter((l) => String(l.player._id || l.player) !== String(playerId)).map((l) => ({ player: l.player._id || l.player, position: l.position }));
    try { await teamsApi.setLineup(active._id, lineup); load(); } catch (err) { setError(err.message); }
  };
  const autobalance = async () => {
    if (!active) return;
    setError('');
    try { await teamsApi.autobalance(active._id); setOk(`The ${active.name} were auto-balanced from the free players.`); load(); }
    catch (err) { setError(err.message); }
  };
  const runSplit = async () => {
    setError('');
    try { setSplit(await gamesApi.split(id)); } catch (err) { setError(err.message); }
  };
  const join = async () => { try { await gamesApi.join(id); setOk('You are in.'); load(); } catch (err) { setError(err.message); } };
  const leave = async () => { try { await gamesApi.leave(id); setOk('You left the game.'); load(); } catch (err) { setError(err.message); } };

  if (!game) return <div className="page"><div className="wrap" style={{ padding: '60px 24px' }}>{error ? <p className="error-box">{error}</p> : <p>Loading the game…</p>}</div></div>;
  const inGame = user && game.players.some((p) => String(p.user?._id || p.user) === user.id);
  return (
    <div className="page">
      <div className="wrap" style={{ paddingTop: 28, paddingBottom: 40 }}>
        <p><Link to="/games">← All games</Link></p>
        <span className="tag tag-blue">{sportLabel(game.sport)}</span>{' '}
        <span className="tag tag-yellow">{game.level}</span>{' '}
        <span className="tag">{game.status}</span>
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 56px)', fontWeight: 900, marginTop: 10 }}>{game.title}</h1>
        <p className="meta">{game.court?.name} · {game.court?.venue} · {fmtDate(game.date)} · {fmtHour(game.startHour)} · {game.players.length}/{game.maxPlayers} players · run by {game.createdBy?.name}</p>
        {error && <p className="error-box" role="alert">{error}</p>}
        {ok && <p className="ok-box" role="status">{ok}</p>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
          {user && !inGame && game.status === 'open' && <MagneticButton className="btn-red" onClick={join}>Join this game</MagneticButton>}
          {user && inGame && <button type="button" className="btn btn-ghost" onClick={leave}>Leave the game</button>}
          <MagneticButton className="btn-yellow" onClick={runSplit}>Split the squads — snake draft</MagneticButton>
        </div>
        {split && (
          <section className="card" style={{ marginTop: 18 }} aria-label="Suggested split">
            <h2 style={{ fontSize: 24 }}>The draft says: fairness {split.fairness} / 100</h2>
            <p>{split.verdict} (skill gap {split.skillGap}).</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {split.squads.map((s) => (
                <div key={s.colour}>
                  <h3>{s.name} <span className="tag">mean skill {s.meanSkill}</span></h3>
                  <ul className="feed">{s.players.map((p) => <li key={p._id}>{p.name} — skill {p.skill}, {p.position || 'any'}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>
        )}
        <section style={{ marginTop: 28 }} aria-labelledby="builder-h">
          <h2 id="builder-h" style={{ fontSize: 30 }}>Team builder</h2>
          <p className="drop-hint">Drag a player card and throw it onto a position — it flies with inertia and lands in the slot. Keyboard: open “Send to position…” on any card. Switch sides with the tabs.</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            {['red', 'blue'].map((c) => (
              <button key={c} type="button" className={`chip${activeTeam === c ? ' on' : ''}`} onClick={() => setActiveTeam(c)} aria-pressed={activeTeam === c}>
                {c === 'red' ? 'Reds' : 'Blues'}{teamByColour(c) ? ` · balance ${teamByColour(c).balance?.score ?? '—'}` : ' · not created'}
              </button>
            ))}
          </div>
          {!active ? (
            <div className="empty" style={{ marginTop: 16 }}>
              <h3>The {activeTeam === 'red' ? 'Reds' : 'Blues'} do not exist yet</h3>
              <p>Create the side, then throw players onto it.</p>
              <MagneticButton className="btn-red" onClick={() => createTeam(activeTeam)}>Create the {activeTeam === 'red' ? 'Reds' : 'Blues'}</MagneticButton>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1fr)', gap: 20, marginTop: 16 }} className="builder-grid">
              <div>
                <h3 style={{ fontSize: 24 }}>{active.name} <span className="tag tag-red">{active.colour}</span></h3>
                <CourtDiagram sport={game.sport} lineup={active.lineup} />
                <div className="position-slots">
                  {(() => {
                    const seenCount = {};
                    return positions.map((pos, i) => {
                      seenCount[pos] = (seenCount[pos] || 0) + 1;
                      const occIdx = seenCount[pos];
                      const atPos = active.lineup.filter((l) => l.position === pos);
                      const slot = atPos[occIdx - 1];
                      const multi = positions.filter((p) => p === pos).length > 1;
                      return (
                        <div key={`${pos}-${i}`} className={`pos-slot${slot ? ' filled' : ''}`} data-position={pos} data-team={active.colour}>
                          <div className="pos-name">{multi ? `${pos} ${occIdx}` : pos}</div>
                          {slot ? (
                            <><div className="who">{slot.player.name}</div>
                            <button type="button" className="btn btn-sm btn-ghost" onClick={() => unassign(slot.player._id || slot.player)}>Remove</button></>
                          ) : (
                            <div className="drop-hint">Drop a player here</div>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
                <div style={{ marginTop: 14 }}>
                  <MagneticButton className="btn-blue" onClick={autobalance}>Auto-balance from free players</MagneticButton>
                </div>
              </div>
              <div>
                <h3 style={{ fontSize: 24 }}>Balance — the maths, shown</h3>
                <BalanceGauge balance={active.balance} />
                <h3 style={{ fontSize: 24, marginTop: 20 }}>Free players ({pool.length})</h3>
                {pool.length ? (
                  <div className="player-pool">
                    {pool.map((p) => <DragCard key={p._id} player={p} positions={positions} onDrop={(pl, pos) => assign(pl, pos)} />)}
                  </div>
                ) : (
                  <p className="drop-hint">Everyone in this game is already on a side. Remove someone from a slot to free them up.</p>
                )}
                <h3 style={{ fontSize: 24, marginTop: 20 }}>Everyone in ({game.players.length})</h3>
                <ul className="feed">
                  {game.players.map((p) => (
                    <li key={p.user?._id || p.user}>{p.user?.name} — skill {p.user?.skill}, {p.user?.position || 'any'}, {p.user?.experience}{assignedIds.has(String(p.user?._id)) ? ' · on a side' : ' · free'}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
