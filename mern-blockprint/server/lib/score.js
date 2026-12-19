// Transparent 0-100 Press Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred technique and session-length comfort;
// a guest gets a labelled neutral midpoint on the personal factors instead
// of a pretend personal score. Ink coverage is scored for everyone: a
// coverage index of 70-90 is the sweet spot (rich, not flooded), while very
// low coverage is under-inked and near-100 coverage risks flooding in the
// demo model. Coverage index values are seeded demo data, not measurements.
const TECHNIQUES = ['risograph', 'letterpress', 'screenprint', 'etching'];
const DIFFICULTIES = ['foundation', 'practice', 'masterclass'];
const SKILL_LEVELS = ['foundation', 'practice', 'masterclass'];

function coveragePoints(coverageIndex) {
  const g = Number(coverageIndex);
  if (g >= 70 && g <= 90) return 25;
  if ((g >= 55 && g < 70) || (g > 90 && g <= 100)) return 16;
  return 7;
}

function fitScore(session, printmaker, viewer) {
  let techPoints; let techNote;
  if (!viewer) {
    techPoints = 15;
    techNote = 'Guest score: sign in to score against your preferred technique';
  } else if (viewer.preferredTechnique === session.technique) {
    techPoints = 30;
    techNote = `This is a ${session.technique} session, your preferred technique`;
  } else {
    techPoints = 10;
    techNote = `A ${session.technique} session, not your preferred ${viewer.preferredTechnique || 'risograph'}`;
  }

  const cPoints = coveragePoints(session.coverageIndex);
  const coverageNote = cPoints === 25
    ? `Coverage index ${session.coverageIndex}: inside the 70-90 ink sweet spot`
    : cPoints === 16
      ? `Coverage index ${session.coverageIndex}: workable ink, outside the 70-90 sweet spot`
      : `Coverage index ${session.coverageIndex}: under-inked — expect pale, patchy pulls`;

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

  const printmakerNote = printmaker && printmaker.ratingCount
    ? `${Number(printmaker.ratingAvg).toFixed(1)} from ${printmaker.ratingCount} review${printmaker.ratingCount === 1 ? '' : 's'}`
    : 'New printmaker - neutral starting score';
  const bedsNote = `${session.bedsLeft} of ${session.bedsTotal} press beds open`;

  const factors = [
    { key: 'technique', label: 'Technique affinity', max: 30, points: techPoints, note: techNote, detail: techNote },
    { key: 'coverage', label: 'Ink-coverage window', max: 25, points: cPoints, note: coverageNote, detail: coverageNote },
    { key: 'duration', label: 'Session-length comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    {
      key: 'printmaker', label: 'Printmaker rating', max: 15,
      points: printmaker && printmaker.ratingCount ? Math.round((printmaker.ratingAvg / 5) * 15) : 9,
      note: printmakerNote, detail: printmakerNote
    },
    {
      key: 'beds', label: 'Press beds open', max: 10,
      points: session.bedsTotal ? Math.round((session.bedsLeft / session.bedsTotal) * 10) : 0,
      note: bedsNote, detail: bedsNote
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}

module.exports = { fitScore, coveragePoints, TECHNIQUES, DIFFICULTIES, SKILL_LEVELS };
