// Transparent 0-100 Table Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred genre and session-length comfort; a
// guest gets a labelled neutral midpoint on the personal factors instead of
// a pretend personal score. Complexity is scored for everyone: a complexity
// index of 35-65 is the sweet spot (meaty but teachable in one sitting),
// while very low complexity is filler and near-100 complexity is a rules
// marathon in the demo model. Complexity values are seeded demo data, not
// measurements of any real game.
const GENRES = ['strategy', 'party', 'cooperative', 'deduction'];
const DIFFICULTIES = ['casual', 'regular', 'expert'];
const SKILL_LEVELS = ['casual', 'regular', 'expert'];

function complexityPoints(complexityIndex) {
  const g = Number(complexityIndex);
  if (g >= 35 && g <= 65) return 25;
  if ((g >= 20 && g < 35) || (g > 65 && g <= 85)) return 16;
  return 7;
}

function fitScore(session, host, viewer) {
  let genrePoints; let genreNote;
  if (!viewer) {
    genrePoints = 15;
    genreNote = 'Guest score: sign in to score against your preferred genre';
  } else if (viewer.preferredGenre === session.genre) {
    genrePoints = 30;
    genreNote = `This is a ${session.genre} table, your preferred genre`;
  } else {
    genrePoints = 10;
    genreNote = `A ${session.genre} table, not your preferred ${viewer.preferredGenre || 'strategy'}`;
  }

  const cPoints = complexityPoints(session.complexityIndex);
  const complexityNote = cPoints === 25
    ? `Complexity index ${session.complexityIndex}: inside the 35-65 teachable sweet spot`
    : cPoints === 16
      ? `Complexity index ${session.complexityIndex}: workable, outside the 35-65 sweet spot`
      : session.complexityIndex > 85
        ? `Complexity index ${session.complexityIndex}: a rules marathon — expect a long teach`
        : `Complexity index ${session.complexityIndex}: light filler — over before the snacks`;

  let lengthPoints; let lengthNote;
  if (!viewer) {
    lengthPoints = 10;
    lengthNote = 'Guest score: sign in to score against your session-length comfort';
  } else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 90;
    if (session.durationMinutes <= comfort) {
      lengthPoints = 20;
      lengthNote = `${session.durationMinutes} minutes is inside your ${comfort}-minute comfort length`;
    } else {
      lengthPoints = Math.max(2, Math.round((comfort / session.durationMinutes) * 20));
      lengthNote = `${session.durationMinutes} minutes stretches past your ${comfort}-minute comfort length`;
    }
  }

  const hostNote = host && host.ratingCount
    ? `${Number(host.ratingAvg).toFixed(1)} from ${host.ratingCount} review${host.ratingCount === 1 ? '' : 's'}`
    : 'New host - neutral starting score';
  const seatsNote = `${session.seatsLeft} of ${session.seatsTotal} seats open`;

  const factors = [
    { key: 'genre', label: 'Genre affinity', max: 30, points: genrePoints, note: genreNote, detail: genreNote },
    { key: 'complexity', label: 'Complexity window', max: 25, points: cPoints, note: complexityNote, detail: complexityNote },
    { key: 'duration', label: 'Session-length comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    {
      key: 'host', label: 'Host rating', max: 15,
      points: host && host.ratingCount ? Math.round((host.ratingAvg / 5) * 15) : 9,
      note: hostNote, detail: hostNote
    },
    {
      key: 'seats', label: 'Seats open', max: 10,
      points: session.seatsTotal ? Math.round((session.seatsLeft / session.seatsTotal) * 10) : 0,
      note: seatsNote, detail: seatsNote
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}

module.exports = { fitScore, complexityPoints, GENRES, DIFFICULTIES, SKILL_LEVELS };
