import React, { useState } from 'react';

// Setlist builder: add songs, drag to reorder, total set time with a
// fit check against the gig slot length.
export default function SetlistBuilder({ initial = [], slotMinutes = 0, onChange, disabled }) {
  const [songs, setSongs] = useState(initial);
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(4);
  const [dragIndex, setDragIndex] = useState(null);

  const total = songs.reduce((s, song) => s + (song.durationMin || 0), 0);
  const over = slotMinutes > 0 && total > slotMinutes;
  const pct = slotMinutes > 0 ? Math.min(100, Math.round((total / slotMinutes) * 100)) : 0;

  function update(next) {
    setSongs(next);
    onChange?.(next);
  }

  function addSong(e) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    update([...songs, { title: clean, durationMin: Math.max(1, Math.min(30, Number(duration) || 4)) }]);
    setTitle('');
  }

  function removeSong(i) {
    update(songs.filter((_, idx) => idx !== i));
  }

  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= songs.length) return;
    const next = [...songs];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  }

  return (
    <div>
      <ol className="setlist" aria-label="Setlist songs in playing order">
        {songs.length === 0 && (
          <li>
            <span className="song-no">–</span>
            <span className="song-title">No songs yet — add your first song below.</span>
            <span className="song-min">0 min</span>
          </li>
        )}
        {songs.map((song, i) => (
          <li
            key={`${song.title}-${i}`}
            draggable={!disabled}
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex === null || dragIndex === i) return;
              const next = [...songs];
              const [moved] = next.splice(dragIndex, 1);
              next.splice(i, 0, moved);
              setDragIndex(null);
              update(next);
            }}
            onDragEnd={() => setDragIndex(null)}
          >
            <span className="song-no">{i + 1}</span>
            <span className="song-title">{song.title}</span>
            <span className="song-min">{song.durationMin} min</span>
            <span className="move-btns">
              <button type="button" className="btn small ghost" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${song.title} up`}>↑</button>
              <button type="button" className="btn small ghost" disabled={disabled || i === songs.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${song.title} down`}>↓</button>
              <button type="button" className="btn small ghost" disabled={disabled} onClick={() => removeSong(i)} aria-label={`Remove ${song.title}`}>✕</button>
            </span>
          </li>
        ))}
      </ol>

      <div className="fit-meter" aria-live="polite">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.875rem' }}>
          <span>Set length: {total} min</span>
          {slotMinutes > 0 && <span>Slot: {slotMinutes} min</span>}
        </div>
        <div className="fit-track" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Set length against slot length">
          <div className={`fit-fill${over ? ' over' : ''}`} style={{ width: `${pct}%` }} />
        </div>
        {over && (
          <p className="error-text" role="alert">
            ⚠ Overrun warning: your set is {total - slotMinutes} minutes longer than the slot. Trim a song or shorten the set before applying.
          </p>
        )}
        {!over && total > 0 && slotMinutes > 0 && (
          <p style={{ color: 'var(--teal)', fontWeight: 700, fontSize: '0.875rem' }}>
            ✓ Fits the slot with {slotMinutes - total} minutes to spare.
          </p>
        )}
      </div>

      <form onSubmit={addSong} className="form-row" style={{ alignItems: 'end' }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="song-title">Song title</label>
          <input
            id="song-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Monsoon Radio"
            disabled={disabled}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="song-min">Minutes</label>
          <input
            id="song-min"
            type="number"
            min="1"
            max="30"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            disabled={disabled}
          />
        </div>
        <div className="field" style={{ marginBottom: 0, gridColumn: '1 / -1' }}>
          <button type="submit" className="btn small mint" disabled={disabled || !title.trim()}>+ Add song</button>
          <span className="hint"> Drag songs to reorder, or use the ↑ ↓ buttons.</span>
        </div>
      </form>
    </div>
  );
}
