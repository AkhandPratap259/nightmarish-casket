// Transparent 0-100 Screen Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred genre and runtime comfort; a guest
// gets a labelled neutral midpoint on the personal factors instead of a
// pretend personal score. Print condition is scored for everyone: the
// print-condition index (0-100, seeded demo data describing the society's
// own print, not a measurement of any real film) scales linearly to 25.
const GENRES = ['noir', 'documentary', 'animation', 'classic'];
const DIFFICULTIES = ['newcomer', 'regular', 'cinephile'];
const SKILL_LEVELS = ['newcomer', 'regular', 'cinephile'];
function printPoints(printIndex) {
  const g = Math.max(0, Math.min(100, Number(printIndex) || 0));
  return Math.round((g / 100) * 25);
}
function fitScore(session, curator, viewer) {
  let genrePoints; let genreNote;
  if (!viewer) { genrePoints = 15; genreNote = 'Guest score: sign in to score against your preferred genre'; }
  else if (viewer.preferredGenre === session.genre) { genrePoints = 30; genreNote = `This is a ${session.genre} screening, your preferred genre`; }
  else { genrePoints = 10; genreNote = `A ${session.genre} screening, not your preferred ${viewer.preferredGenre || 'noir'}`; }
  const pPoints = printPoints(session.printIndex);
  const printNote = session.printIndex >= 90
    ? `Print-condition index ${session.printIndex}: a near-pristine society print`
    : session.printIndex >= 75
      ? `Print-condition index ${session.printIndex}: a good print with honest wear`
      : `Print-condition index ${session.printIndex}: a worn print — expect scratches and splices`;
  let lengthPoints; let lengthNote;
  if (!viewer) { lengthPoints = 10; lengthNote = 'Guest score: sign in to score against your runtime comfort'; }
  else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 120;
    if (session.durationMinutes <= comfort) { lengthPoints = 20; lengthNote = `${session.durationMinutes} minutes is inside your ${comfort}-minute runtime comfort`; }
    else { lengthPoints = Math.max(2, Math.round((comfort / session.durationMinutes) * 20)); lengthNote = `${session.durationMinutes} minutes stretches past your ${comfort}-minute runtime comfort`; }
  }
  const curatorNote = curator && curator.ratingCount
    ? `${Number(curator.ratingAvg).toFixed(1)} from ${curator.ratingCount} review${curator.ratingCount === 1 ? '' : 's'}`
    : 'New curator - neutral starting score';
  const seatsNote = `${session.seatsLeft} of ${session.seatsTotal} seats open`;
  const factors = [
    { key: 'genre', label: 'Genre affinity', max: 30, points: genrePoints, note: genreNote, detail: genreNote },
    { key: 'print', label: 'Print condition', max: 25, points: pPoints, note: printNote, detail: printNote },
    { key: 'duration', label: 'Runtime comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    { key: 'curator', label: 'Curator rating', max: 15, points: curator && curator.ratingCount ? Math.round((curator.ratingAvg / 5) * 15) : 9, note: curatorNote, detail: curatorNote },
    { key: 'seats', label: 'Seats open', max: 10, points: session.seatsTotal ? Math.round((session.seatsLeft / session.seatsTotal) * 10) : 0, note: seatsNote, detail: seatsNote }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}
module.exports = { fitScore, printPoints, GENRES, DIFFICULTIES, SKILL_LEVELS };
