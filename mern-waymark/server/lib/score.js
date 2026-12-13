// Transparent 0–100 Trail Fit Score. Every factor is shown to the user and
// the factors always sum to the score. Viewer-aware: a signed-in hiker is
// scored on their favourite terrains, skill level and comfort distance; a
// guest gets the neutral midpoint on the personal factors, labelled as such.
const LEVELS = { Beginner: 1, Intermediate: 2, Advanced: 3 };
function fitScore(hike, host, viewer) {
  const terrains = (viewer && viewer.favouriteTerrains) || [];
  const terrainHit = terrains.some((t) => t.toLowerCase() === String(hike.terrain).toLowerCase());

  let fitnessPoints; let fitnessDetail;
  if (!viewer) { fitnessPoints = 13; fitnessDetail = 'Sign in to score against your skill level'; }
  else if (hike.difficulty === 'All levels') { fitnessPoints = 22; fitnessDetail = 'Open to every skill level'; }
  else {
    const gap = Math.abs((LEVELS[viewer.skillLevel] || 1) - (LEVELS[hike.difficulty] || 1));
    fitnessPoints = gap === 0 ? 25 : gap === 1 ? 14 : 5;
    fitnessDetail = gap === 0
      ? `Pitched at your level (${viewer.skillLevel})`
      : `Pitched at ${hike.difficulty}; you are ${viewer.skillLevel}`;
  }

  let distancePoints; let distanceDetail;
  if (!viewer) { distancePoints = 10; distanceDetail = 'Sign in to score against your comfort distance'; }
  else {
    const comfort = Number(viewer.comfortKm) > 0 ? Number(viewer.comfortKm) : 12;
    if (hike.distanceKm <= comfort) {
      distancePoints = 20;
      distanceDetail = `${hike.distanceKm} km is inside your ${comfort} km comfort distance`;
    } else {
      distancePoints = Math.max(2, Math.round((comfort / hike.distanceKm) * 20));
      distanceDetail = `${hike.distanceKm} km stretches past your ${comfort} km comfort distance`;
    }
  }

  const factors = [
    {
      key: 'terrain', label: 'Terrain affinity', max: 30,
      points: !viewer ? 15 : terrainHit ? 30 : 7,
      detail: !viewer ? 'Sign in to score against your terrains' : terrainHit ? `“${hike.terrain}” is one of your favourites` : `“${hike.terrain}” would be new ground for you`
    },
    { key: 'fitness', label: 'Fitness fit', max: 25, points: fitnessPoints, detail: fitnessDetail },
    { key: 'distance', label: 'Distance comfort', max: 20, points: distancePoints, detail: distanceDetail },
    {
      key: 'guide', label: 'Guide rating', max: 15,
      points: host && host.ratingCount ? Math.round((host.ratingAvg / 5) * 15) : 9,
      detail: host && host.ratingCount ? `${host.ratingAvg.toFixed(1)} from ${host.ratingCount} review${host.ratingCount === 1 ? '' : 's'}` : 'New guide — neutral starting score'
    },
    {
      key: 'spots', label: 'Spots still open', max: 10,
      points: hike.spotsTotal ? Math.round((hike.spotsLeft / hike.spotsTotal) * 10) : 0,
      detail: `${hike.spotsLeft} of ${hike.spotsTotal} spots left`
    }
  ];
  const score = factors.reduce((s, f) => s + f.points, 0);
  return { score, factors };
}
module.exports = { fitScore };
