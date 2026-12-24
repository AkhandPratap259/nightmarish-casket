// Transparent 0-100 Bloom Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred style and session comfort; a guest
// gets a labelled neutral midpoint on the personal factors instead of a
// pretend personal score. Stem freshness is scored for everyone: the
// stem-freshness index (0-100, seeded demo data describing the atelier's own
// bouquet, not a measurement of any real flowers) scales linearly to 25.
const GENRES = ['romantic', 'wild', 'minimal', 'ikebana'];
const DIFFICULTIES = ['newcomer', 'regular', 'pro'];
const SKILL_LEVELS = ['newcomer', 'regular', 'pro'];
function freshnessPoints(freshnessIndex) {
  const g = Math.max(0, Math.min(100, Number(freshnessIndex) || 0));
  return Math.round((g / 100) * 25);
}
function fitScore(session, florist, viewer) {
  let stylePoints; let styleNote;
  if (!viewer) { stylePoints = 15; styleNote = 'Guest score: sign in to score against your preferred style'; }
  else if (viewer.preferredStyle === session.style) { stylePoints = 30; styleNote = `This is a ${session.style} workshop, your preferred style`; }
  else { stylePoints = 10; styleNote = `A ${session.style} workshop, not your preferred ${viewer.preferredStyle || 'romantic'}`; }
  const pPoints = freshnessPoints(session.freshnessIndex);
  const bouquetNote = session.freshnessIndex >= 90
    ? `Stem-freshness index ${session.freshnessIndex}: market-morning stems, firm petals and clean water`
    : session.freshnessIndex >= 75
      ? `Stem-freshness index ${session.freshnessIndex}: good stems with honest softness at the edges`
      : `Stem-freshness index ${session.freshnessIndex}: tired stems — expect droop and a shorter vase life`;
  let lengthPoints; let lengthNote;
  if (!viewer) { lengthPoints = 10; lengthNote = 'Guest score: sign in to score against your session comfort'; }
  else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 120;
    if (session.durationMinutes <= comfort) { lengthPoints = 20; lengthNote = `${session.durationMinutes} minutes is inside your ${comfort}-minute session comfort`; }
    else { lengthPoints = Math.max(2, Math.round((comfort / session.durationMinutes) * 20)); lengthNote = `${session.durationMinutes} minutes stretches past your ${comfort}-minute session comfort`; }
  }
  const floristNote = florist && florist.ratingCount
    ? `${Number(florist.ratingAvg).toFixed(1)} from ${florist.ratingCount} review${florist.ratingCount === 1 ? '' : 's'}`
    : 'New florist - neutral starting score';
  const seatsNote = `${session.seatsLeft} of ${session.seatsTotal} seats open`;
  const factors = [
    { key: 'style', label: 'Style affinity', max: 30, points: stylePoints, note: styleNote, detail: styleNote },
    { key: 'freshness', label: 'Stem freshness', max: 25, points: pPoints, note: bouquetNote, detail: bouquetNote },
    { key: 'duration', label: 'Session comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    { key: 'florist', label: 'Florist rating', max: 15, points: florist && florist.ratingCount ? Math.round((florist.ratingAvg / 5) * 15) : 9, note: floristNote, detail: floristNote },
    { key: 'seats', label: 'Seats open', max: 10, points: session.seatsTotal ? Math.round((session.seatsLeft / session.seatsTotal) * 10) : 0, note: seatsNote, detail: seatsNote }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}
module.exports = { fitScore, freshnessPoints, GENRES, DIFFICULTIES, SKILL_LEVELS };
