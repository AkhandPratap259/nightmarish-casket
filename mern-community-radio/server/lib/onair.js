// The ON AIR engine: given a station's weekly shows and a moment in time,
// work out what is broadcasting now, what is next, and how long is left.
// Overnight shows (endMin <= startMin) cross midnight, so a show that
// started yesterday evening can still be on air after midnight.

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function fmtMin(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Does a show cover this minute of the week? weekMin is 0..10079
// (dayOfWeek * 1440 + minute of day).
function showCovers(show, weekMin) {
  const start = show.dayOfWeek * 1440 + show.startMin;
  const len = show.endMin > show.startMin
    ? show.endMin - show.startMin
    : (1440 - show.startMin) + show.endMin; // overnight wrap
  const end = start + len;
  return (weekMin >= start && weekMin < end) ||
    (weekMin + 10080 >= start && weekMin + 10080 < end); // week wrap
}

// Two weekly slots overlap (same weekday, minutes after midnight, with
// overnight wrap). Returns the clashing show or null.
function findClash(existingShows, dayOfWeek, startMin, endMin, ignoreId) {
  const spans = (s, e) => (e > s ? [[s, e]] : [[s, 1440], [0, e]]);
  const next = spans(startMin, endMin);
  for (const s of existingShows) {
    if (ignoreId && String(s._id) === String(ignoreId)) continue;
    if (s.dayOfWeek !== dayOfWeek) continue;
    for (const [a, b] of spans(s.startMin, s.endMin)) {
      for (const [c, d] of next) {
        if (a < d && c < b) return s;
      }
    }
  }
  return null;
}

function onAirNow(shows, now = new Date()) {
  const live = shows.filter((s) => s.live !== false);
  const day = now.getDay();
  const weekMin = day * 1440 + now.getHours() * 60 + now.getMinutes();

  const current = live.find((s) => showCovers(s, weekMin)) || null;

  // Next show: the live show whose next start is soonest after now.
  let next = null;
  let nextInMin = Infinity;
  for (const s of live) {
    const start = s.dayOfWeek * 1440 + s.startMin;
    let delta = start - weekMin;
    if (delta <= 0) delta += 10080;
    if (delta < nextInMin) { nextInMin = delta; next = s; }
  }

  let minutesLeft = null;
  if (current) {
    const start = current.dayOfWeek * 1440 + current.startMin;
    const len = current.endMin > current.startMin
      ? current.endMin - current.startMin
      : (1440 - current.startMin) + current.endMin;
    let elapsed = weekMin - start;
    if (elapsed < 0) elapsed += 10080;
    minutesLeft = len - elapsed;
  }

  return {
    now: now.toISOString(),
    dayName: DAY_NAMES[day],
    time: fmtMin(now.getHours() * 60 + now.getMinutes()),
    current: current ? {
      id: current._id, title: current.title, presenterName: current.presenterName,
      genre: current.genre, dayOfWeek: current.dayOfWeek,
      slot: `${fmtMin(current.startMin)}–${fmtMin(current.endMin)}`,
      minutesLeft
    } : null,
    next: next ? {
      id: next._id, title: next.title, presenterName: next.presenterName,
      genre: next.genre, dayName: DAY_NAMES[next.dayOfWeek],
      slot: `${fmtMin(next.startMin)}–${fmtMin(next.endMin)}`,
      startsInMin: nextInMin
    } : null
  };
}

module.exports = { DAY_NAMES, fmtMin, showCovers, findClash, onAirNow };
