// Transparent 0-100 Cabinet Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// player is scored on their preferred genre and session comfort; a guest
// gets a labelled neutral midpoint on the personal factors instead of a
// pretend personal score. Cabinet condition is scored for everyone: the
// cabinet-condition index (0-100, seeded demo data describing the arcade's own
// cabinet, not a measurement of any real machine) scales linearly to 25.
const GENRES = ['racing', 'rhythm', 'puzzle', 'versus'];
const DIFFICULTIES = ['newcomer', 'regular', 'pro'];
const SKILL_LEVELS = ['newcomer', 'regular', 'pro'];
function cabinetPoints(cabinetIndex) {
  const g = Math.max(0, Math.min(100, Number(cabinetIndex) || 0));
  return Math.round((g / 100) * 25);
}
function fitScore(session, host, viewer) {
  let genrePoints; let genreNote;
  if (!viewer) { genrePoints = 15; genreNote = 'Guest score: sign in to score against your preferred genre'; }
  else if (viewer.preferredGenre === session.genre) { genrePoints = 30; genreNote = `This is a ${session.genre} arcade night, your preferred genre`; }
  else { genrePoints = 10; genreNote = `A ${session.genre} arcade night, not your preferred ${viewer.preferredGenre || 'racing'}`; }
  const pPoints = cabinetPoints(session.cabinetIndex);
  const cabinetNote = session.cabinetIndex >= 90
    ? `Cabinet-condition index ${session.cabinetIndex}: a near-pristine cabinet, crisp CRT and tight sticks`
    : session.cabinetIndex >= 75
      ? `Cabinet-condition index ${session.cabinetIndex}: a good cabinet with honest wear`
      : `Cabinet-condition index ${session.cabinetIndex}: a worn cabinet — expect a soft picture and loose buttons`;
  let lengthPoints; let lengthNote;
  if (!viewer) { lengthPoints = 10; lengthNote = 'Guest score: sign in to score against your session comfort'; }
  else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 120;
    if (session.durationMinutes <= comfort) { lengthPoints = 20; lengthNote = `${session.durationMinutes} minutes is inside your ${comfort}-minute session comfort`; }
    else { lengthPoints = Math.max(2, Math.round((comfort / session.durationMinutes) * 20)); lengthNote = `${session.durationMinutes} minutes stretches past your ${comfort}-minute session comfort`; }
  }
  const hostNote = host && host.ratingCount
    ? `${Number(host.ratingAvg).toFixed(1)} from ${host.ratingCount} review${host.ratingCount === 1 ? '' : 's'}`
    : 'New host - neutral starting score';
  const stationsNote = `${session.stationsLeft} of ${session.stationsTotal} stations open`;
  const factors = [
    { key: 'genre', label: 'Genre affinity', max: 30, points: genrePoints, note: genreNote, detail: genreNote },
    { key: 'cabinet', label: 'Cabinet condition', max: 25, points: pPoints, note: cabinetNote, detail: cabinetNote },
    { key: 'duration', label: 'Session comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    { key: 'host', label: 'Host rating', max: 15, points: host && host.ratingCount ? Math.round((host.ratingAvg / 5) * 15) : 9, note: hostNote, detail: hostNote },
    { key: 'stations', label: 'Stations open', max: 10, points: session.stationsTotal ? Math.round((session.stationsLeft / session.stationsTotal) * 10) : 0, note: stationsNote, detail: stationsNote }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}
module.exports = { fitScore, cabinetPoints, GENRES, DIFFICULTIES, SKILL_LEVELS };
