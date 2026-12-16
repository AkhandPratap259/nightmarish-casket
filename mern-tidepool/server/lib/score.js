// Transparent 0-100 Tide Fit Score. Every factor is shown to the user and
// the factors always sum exactly to the score. Viewer-aware: a signed-in
// member is scored on their preferred habitat and walk-length comfort; a
// guest gets a labelled neutral midpoint on the personal factors instead of
// a pretend personal score. Tide-window quality is scored for everyone: a
// low tide (roughly 0.3-0.9 m) exposes the pools and reef flat, while a
// high tide covers them.
const HABITATS = ['rockpool', 'mangrove', 'estuary', 'reef-flat'];
const DIFFICULTIES = ['gentle', 'moderate', 'strong'];
const FITNESS_LEVELS = ['gentle', 'moderate', 'strong'];

function tidePoints(tideHeightM) {
  const t = Number(tideHeightM);
  if (t >= 0.3 && t <= 0.9) return 25;
  if ((t > 0.9 && t <= 1.4) || (t >= 0.1 && t < 0.3)) return 16;
  return 7;
}

function fitScore(walk, guide, viewer) {
  let habitatPoints; let habitatNote;
  if (!viewer) {
    habitatPoints = 15;
    habitatNote = 'Guest score: sign in to score against your preferred habitat';
  } else if (viewer.preferredHabitat === walk.habitat) {
    habitatPoints = 30;
    habitatNote = `This is a ${walk.habitat} walk, your preferred habitat`;
  } else {
    habitatPoints = 10;
    habitatNote = `A ${walk.habitat} walk, not your preferred ${viewer.preferredHabitat || 'rockpool'}`;
  }

  const tPoints = tidePoints(walk.tideHeightM);
  const tideNote = tPoints === 25
    ? `Tide at ${walk.tideHeightM} m: low enough to expose the pools`
    : tPoints === 16
      ? `Tide at ${walk.tideHeightM} m: workable, but the best pools stay partly covered`
      : `Tide at ${walk.tideHeightM} m: high water covers most of the habitat`;

  let lengthPoints; let lengthNote;
  if (!viewer) {
    lengthPoints = 10;
    lengthNote = 'Guest score: sign in to score against your walk-length comfort';
  } else {
    const comfort = Number(viewer.comfortMinutes) > 0 ? Number(viewer.comfortMinutes) : 120;
    if (walk.durationMinutes <= comfort) {
      lengthPoints = 20;
      lengthNote = `${walk.durationMinutes} minutes is inside your ${comfort}-minute comfort length`;
    } else {
      lengthPoints = Math.max(2, Math.round((comfort / walk.durationMinutes) * 20));
      lengthNote = `${walk.durationMinutes} minutes stretches past your ${comfort}-minute comfort length`;
    }
  }

  const guideNote = guide && guide.ratingCount
    ? `${Number(guide.ratingAvg).toFixed(1)} from ${guide.ratingCount} review${guide.ratingCount === 1 ? '' : 's'}`
    : 'New guide - neutral starting score';
  const spotsNote = `${walk.spotsLeft} of ${walk.spotsTotal} spots left`;

  const factors = [
    { key: 'habitat', label: 'Habitat affinity', max: 30, points: habitatPoints, note: habitatNote, detail: habitatNote },
    { key: 'tide', label: 'Tide-window quality', max: 25, points: tPoints, note: tideNote, detail: tideNote },
    { key: 'duration', label: 'Duration comfort', max: 20, points: lengthPoints, note: lengthNote, detail: lengthNote },
    {
      key: 'guide', label: 'Guide rating', max: 15,
      points: guide && guide.ratingCount ? Math.round((guide.ratingAvg / 5) * 15) : 9,
      note: guideNote, detail: guideNote
    },
    {
      key: 'spots', label: 'Spots still open', max: 10,
      points: walk.spotsTotal ? Math.round((walk.spotsLeft / walk.spotsTotal) * 10) : 0,
      note: spotsNote, detail: spotsNote
    }
  ];
  return { score: factors.reduce((s, f) => s + f.points, 0), factors };
}

module.exports = { fitScore, tidePoints, HABITATS, DIFFICULTIES, FITNESS_LEVELS };
