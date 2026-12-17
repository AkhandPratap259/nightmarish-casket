// Transparent 0-100 Pit Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred kart class and heat-length comfort;
// a guest gets a labelled neutral midpoint on the personal factors instead
// of a pretend personal score. Track-grip quality is scored for everyone:
// a grip index of 70-90 is the sweet spot (rubbered-in, not greasy), while
// very low grip is slippery and near-100 grip overheats tyres in the demo
// model. Grip index values are seeded demo data, not live telemetry.
const KART_CLASSES = ['rookie', 'sprint', 'endurance', 'pro'];
const DIFFICULTIES = ['novice', 'club', 'elite'];
const SKILL_LEVELS = ['novice', 'club', 'elite'];

function gripPoints(gripIndex) {
  const g = Number(gripIndex);
  if (g >= 70 && g <= 90) return 25;
  if ((g >= 55 && g < 70) || (g > 90 && g <= 100)) return 16;
  return 7;
}

function fitScore(heat, marshal, viewer) {
  let classPoints; let classNote;
  if (!viewer) {
    classPoints = 15;
    classNote = 'Guest score: sign in to score against your preferred kart class';
  } else if (viewer.preferredClass === heat.kartClass) {
    classPoints = 30;
    classNote = `This is a ${heat.kartClass} heat, your preferred kart class`;
  } else {
    classPoints = 10;
    classNote = `A ${heat.kartClass} heat, not your preferred ${viewer.preferredClass || 'rookie'}`;
  }

  const gPoints = gripPoints(heat.gripIndex);
  const gripNote = gPoints === 25
    ? `Grip index ${heat.gripIndex}: inside the 70-90 sweet spot`
    : gPoints === 16
      ? `Grip index ${heat.gripIndex}: workable, outside the 70-90 sweet spot`
      : `Grip index ${heat.gripIndex}: slippery — expect a cautious heat`;

  let lengthPoints; let lengthNote;
  if (!viewer) {
    lengthPoints = 10;
    lengthNote = 'Guest score: sign in to score against your heat-length comfort';
  } else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 45;
    if (heat.durationMinutes <= comfort) {
      lengthPoints = 20;
      lengthNote = `${heat.durationMinutes} minutes is inside your ${comfort}-minute comfort length`;
    } else {
      lengthPoints = Math.max(2, Math.round((comfort / heat.durationMinutes) * 20));
      lengthNote = `${heat.durationMinutes} minutes stretches past your ${comfort}-minute comfort length`;
    }
  }

  const marshalNote = marshal && marshal.ratingCount
    ? `${Number(marshal.ratingAvg).toFixed(1)} from ${marshal.ratingCount} review${marshal.ratingCount === 1 ? '' : 's'}`
    : 'New marshal - neutral starting score';
  const kartsNote = `${heat.kartsLeft} of ${heat.kartsTotal} karts left`;

  const factors = [
    { key: 'kartClass', label: 'Kart class affinity', max: 30, points: classPoints, note: classNote, detail: classNote },
    { key: 'grip', label: 'Track-grip window', max: 25, points: gPoints, note: gripNote, detail: gripNote },
    { key: 'duration', label: 'Heat-length comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    {
      key: 'marshal', label: 'Marshal rating', max: 15,
      points: marshal && marshal.ratingCount ? Math.round((marshal.ratingAvg / 5) * 15) : 9,
      note: marshalNote, detail: marshalNote
    },
    {
      key: 'karts', label: 'Karts still open', max: 10,
      points: heat.kartsTotal ? Math.round((heat.kartsLeft / heat.kartsTotal) * 10) : 0,
      note: kartsNote, detail: kartsNote
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}

module.exports = { fitScore, gripPoints, KART_CLASSES, DIFFICULTIES, SKILL_LEVELS };
