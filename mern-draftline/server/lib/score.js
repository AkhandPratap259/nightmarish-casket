// Transparent 0-100 Draft Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred discipline and session-length comfort;
// a guest gets a labelled neutral midpoint on the personal factors instead
// of a pretend personal score. Drawing-detail quality is scored for everyone:
// a detail index of 70-90 is the sweet spot (resolved, not over-drawn), while
// very low detail is under-resolved and near-100 detail is over-drawn in the
// demo model. Detail index values are seeded demo data, not live measurements.
const DISCIPLINES = ['housing', 'civic', 'interior', 'landscape'];
const DIFFICULTIES = ['foundation', 'practice', 'masterclass'];
const SKILL_LEVELS = ['foundation', 'practice', 'masterclass'];

function detailPoints(detailIndex) {
  const g = Number(detailIndex);
  if (g >= 70 && g <= 90) return 25;
  if ((g >= 55 && g < 70) || (g > 90 && g <= 100)) return 16;
  return 7;
}

function fitScore(session, architect, viewer) {
  let classPoints; let classNote;
  if (!viewer) {
    classPoints = 15;
    classNote = 'Guest score: sign in to score against your preferred discipline';
  } else if (viewer.preferredDiscipline === session.discipline) {
    classPoints = 30;
    classNote = `This is a ${session.discipline} session, your preferred discipline`;
  } else {
    classPoints = 10;
    classNote = `A ${session.discipline} session, not your preferred ${viewer.preferredDiscipline || 'housing'}`;
  }

  const gPoints = detailPoints(session.detailIndex);
  const detailNote = gPoints === 25
    ? `Detail index ${session.detailIndex}: inside the 70-90 sweet spot`
    : gPoints === 16
      ? `Detail index ${session.detailIndex}: workable, outside the 70-90 sweet spot`
      : `Detail index ${session.detailIndex}: under-resolved — expect broad-brush feedback`;

  let lengthPoints; let lengthNote;
  if (!viewer) {
    lengthPoints = 10;
    lengthNote = 'Guest score: sign in to score against your session-length comfort';
  } else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 45;
    if (session.durationMinutes <= comfort) {
      lengthPoints = 20;
      lengthNote = `${session.durationMinutes} minutes is inside your ${comfort}-minute comfort length`;
    } else {
      lengthPoints = Math.max(2, Math.round((comfort / session.durationMinutes) * 20));
      lengthNote = `${session.durationMinutes} minutes stretches past your ${comfort}-minute comfort length`;
    }
  }

  const architectNote = architect && architect.ratingCount
    ? `${Number(architect.ratingAvg).toFixed(1)} from ${architect.ratingCount} review${architect.ratingCount === 1 ? '' : 's'}`
    : 'New architect - neutral starting score';
  const seatsNote = `${session.seatsLeft} of ${session.seatsTotal} seats left`;

  const factors = [
    { key: 'discipline', label: 'Discipline affinity', max: 30, points: classPoints, note: classNote, detail: classNote },
    { key: 'detail', label: 'Drawing-detail window', max: 25, points: gPoints, note: detailNote, detail: detailNote },
    { key: 'duration', label: 'Session-length comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    {
      key: 'architect', label: 'Architect rating', max: 15,
      points: architect && architect.ratingCount ? Math.round((architect.ratingAvg / 5) * 15) : 9,
      note: architectNote, detail: architectNote
    },
    {
      key: 'seats', label: 'Seats still open', max: 10,
      points: session.seatsTotal ? Math.round((session.seatsLeft / session.seatsTotal) * 10) : 0,
      note: seatsNote, detail: seatsNote
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}

module.exports = { fitScore, detailPoints, DISCIPLINES, DIFFICULTIES, SKILL_LEVELS };
