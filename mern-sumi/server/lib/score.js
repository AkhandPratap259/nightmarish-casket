// Transparent 0-100 Stroke Fit Score. Every factor is shown to the user and
// the factors always sum to the score. Viewer-aware: a signed-in member is
// scored on favourite scripts, skill level and session-length comfort; a
// guest gets the neutral midpoint on the personal factors, labelled as such.
const LEVELS = { Beginner: 1, Intermediate: 2, Advanced: 3 };
function fitScore(session, instructor, viewer) {
  const scripts = (viewer && viewer.favouriteScripts) || [];
  const scriptHit = scripts.some((s) => s.toLowerCase() === String(session.script).toLowerCase());
  let levelPoints; let levelDetail;
  if (!viewer) { levelPoints = 13; levelDetail = 'Sign in to score against your skill level'; }
  else if (session.level === 'All levels') { levelPoints = 22; levelDetail = 'Open to every skill level'; }
  else {
    const gap = Math.abs((LEVELS[viewer.skillLevel] || 1) - (LEVELS[session.level] || 1));
    levelPoints = gap === 0 ? 25 : gap === 1 ? 14 : 5;
    levelDetail = gap === 0 ? `Pitched at your level (${viewer.skillLevel})` : `Pitched at ${session.level}; you are ${viewer.skillLevel}`;
  }
  let lengthPoints; let lengthDetail;
  if (!viewer) { lengthPoints = 10; lengthDetail = 'Sign in to score against your session-length comfort'; }
  else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 90;
    if (session.durationMinutes <= comfort) {
      lengthPoints = 20;
      lengthDetail = `${session.durationMinutes} minutes is inside your ${comfort}-minute comfort length`;
    } else {
      lengthPoints = Math.max(2, Math.round((comfort / session.durationMinutes) * 20));
      lengthDetail = `${session.durationMinutes} minutes stretches past your ${comfort}-minute comfort length`;
    }
  }
  const factors = [
    {
      key: 'script', label: 'Script affinity', max: 30,
      points: !viewer ? 15 : scriptHit ? 30 : 7,
      detail: !viewer ? 'Sign in to score against your favourite scripts' : scriptHit ? `"${session.script}" is one of your favourites` : `"${session.script}" would be a new script for you`
    },
    { key: 'level', label: 'Level fit', max: 25, points: levelPoints, detail: levelDetail },
    { key: 'length', label: 'Session-length comfort', max: 20, points: lengthPoints, detail: lengthDetail },
    {
      key: 'instructor', label: 'Instructor rating', max: 15,
      points: instructor && instructor.ratingCount ? Math.round((instructor.ratingAvg / 5) * 15) : 9,
      detail: instructor && instructor.ratingCount ? `${instructor.ratingAvg.toFixed(1)} from ${instructor.ratingCount} review${instructor.ratingCount === 1 ? '' : 's'}` : 'New instructor - neutral starting score'
    },
    {
      key: 'seats', label: 'Seats still open', max: 10,
      points: session.seatsTotal ? Math.round((session.seatsLeft / session.seatsTotal) * 10) : 0,
      detail: `${session.seatsLeft} of ${session.seatsTotal} seats left`
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}
module.exports = { fitScore };
