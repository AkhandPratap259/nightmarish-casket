// Transparent 0-100 Berth Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred berth, preferred departure window and
// journey-length comfort; a guest gets a labelled neutral midpoint on the
// personal factors instead of a pretend personal score.
const BERTH_TYPES = ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper'];
const COACH_TYPES = ['Sleeper', 'AC 3-Tier', 'AC 2-Tier', 'First'];
// Departure windows by local hour of departure. 'late-night' wraps midnight.
const WINDOWS = {
  morning: { label: 'morning (05:00-12:00)', start: 5, end: 12 },
  afternoon: { label: 'afternoon (12:00-17:00)', start: 12, end: 17 },
  evening: { label: 'evening (17:00-21:00)', start: 17, end: 21 },
  'late-night': { label: 'late night (21:00-01:00)', start: 21, end: 25 }
};

function hourInWindow(hour, win) {
  const h = hour < win.start && win.end > 24 ? hour + 24 : hour;
  return h >= win.start && h < win.end;
}
// Hours from the departure hour to the nearest edge of the window (0 inside).
function hoursOutsideWindow(hour, win) {
  if (hourInWindow(hour, win)) return 0;
  const candidates = [hour, hour + 24, hour - 24];
  let best = Infinity;
  for (const h of candidates) {
    if (h < win.start) best = Math.min(best, win.start - h);
    if (h >= win.end) best = Math.min(best, h - win.end + 1);
  }
  return best;
}

function fitScore(departure, conductor, viewer) {
  const offered = departure.berthTypes || [];

  let berthPoints; let berthNote;
  if (!viewer) {
    berthPoints = 15;
    berthNote = 'Guest score: sign in to score against your preferred berth';
  } else if (offered.includes(viewer.preferredBerth)) {
    berthPoints = 30;
    berthNote = `Your preferred ${viewer.preferredBerth} berth is offered on this coach`;
  } else {
    berthPoints = 8;
    berthNote = `No ${viewer.preferredBerth} berth on this coach (offers ${offered.join(', ') || 'none listed'})`;
  }

  let windowPoints; let windowNote;
  const depDate = new Date(departure.departsAt);
  const hour = depDate.getHours();
  if (!viewer) {
    windowPoints = 13;
    windowNote = 'Guest score: sign in to score against your departure window';
  } else {
    const win = WINDOWS[viewer.preferredWindow] || WINDOWS.evening;
    const outside = hoursOutsideWindow(hour, win);
    if (outside === 0) {
      windowPoints = 25;
      windowNote = `Departs inside your ${win.label} window`;
    } else if (outside <= 2) {
      windowPoints = 14;
      windowNote = `Departs just outside your ${win.label} window`;
    } else {
      windowPoints = 6;
      windowNote = `Departs well outside your ${win.label} window`;
    }
  }

  let lengthPoints; let lengthNote;
  if (!viewer) {
    lengthPoints = 10;
    lengthNote = 'Guest score: sign in to score against your journey-length comfort';
  } else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 720;
    if (departure.durationMinutes <= comfort) {
      lengthPoints = 20;
      lengthNote = `${departure.durationMinutes} minutes is inside your ${comfort}-minute comfort length`;
    } else {
      lengthPoints = Math.max(2, Math.round((comfort / departure.durationMinutes) * 20));
      lengthNote = `${departure.durationMinutes} minutes stretches past your ${comfort}-minute comfort length`;
    }
  }

  const factors = [
    { key: 'berth', label: 'Berth preference match', max: 30, points: berthPoints, note: berthNote, detail: berthNote },
    { key: 'window', label: 'Departure-window comfort', max: 25, points: windowPoints, note: windowNote, detail: windowNote },
    { key: 'length', label: 'Journey-length comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    {
      key: 'conductor', label: 'Conductor rating', max: 15,
      points: conductor && conductor.ratingCount ? Math.round((conductor.ratingAvg / 5) * 15) : 9,
      note: conductor && conductor.ratingCount
        ? `${conductor.ratingAvg.toFixed(1)} from ${conductor.ratingCount} review${conductor.ratingCount === 1 ? '' : 's'}`
        : 'New conductor - neutral starting score',
      detail: conductor && conductor.ratingCount
        ? `${conductor.ratingAvg.toFixed(1)} from ${conductor.ratingCount} review${conductor.ratingCount === 1 ? '' : 's'}`
        : 'New conductor - neutral starting score'
    },
    {
      key: 'berths', label: 'Berths still open', max: 10,
      points: departure.berthsTotal ? Math.round((departure.berthsLeft / departure.berthsTotal) * 10) : 0,
      note: `${departure.berthsLeft} of ${departure.berthsTotal} berths left`,
      detail: `${departure.berthsLeft} of ${departure.berthsTotal} berths left`
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}

module.exports = { fitScore, BERTH_TYPES, COACH_TYPES, WINDOWS };
