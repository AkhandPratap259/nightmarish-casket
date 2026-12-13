// Transparent 0–100 Studio Fit Score. Every factor is shown to the user and
// the factors always sum to the score. Viewer-aware: a signed-in member is
// scored on their favourite techniques, skill level and colours; a guest
// gets the neutral midpoint on the personal factors, labelled as such.
const LEVELS = { Beginner: 1, Intermediate: 2, Advanced: 3 };
function fitScore(session, host, viewer) {
  const techniques = (viewer && viewer.favouriteTechniques) || [];
  const colours = ((viewer && viewer.favouriteColours) || []).map((c) => c.toLowerCase());
  const palette = (session.palette || []).map((c) => String(c).toLowerCase());
  const techHit = techniques.some((t) => t.toLowerCase() === String(session.technique).toLowerCase());
  const colourHits = palette.filter((c) => colours.includes(c)).length;

  let levelPoints; let levelDetail;
  if (!viewer) { levelPoints = 13; levelDetail = 'Sign in to score against your skill level'; }
  else if (session.level === 'All levels') { levelPoints = 22; levelDetail = 'Open to every skill level'; }
  else {
    const gap = Math.abs((LEVELS[viewer.skillLevel] || 1) - (LEVELS[session.level] || 1));
    levelPoints = gap === 0 ? 25 : gap === 1 ? 14 : 5;
    levelDetail = gap === 0
      ? `Pitched at your level (${viewer.skillLevel})`
      : `Pitched at ${session.level}; you are ${viewer.skillLevel}`;
  }

  const factors = [
    {
      key: 'technique', label: 'Technique affinity', max: 30,
      points: !viewer ? 15 : techHit ? 30 : 7,
      detail: !viewer ? 'Sign in to score against your techniques' : techHit ? `“${session.technique}” is one of your favourites` : `“${session.technique}” would be new to you`
    },
    { key: 'level', label: 'Level fit', max: 25, points: levelPoints, detail: levelDetail },
    {
      key: 'palette', label: 'Palette match', max: 20,
      points: !viewer ? 10 : palette.length ? Math.round((colourHits / palette.length) * 20) : 10,
      detail: !viewer ? 'Sign in to score against your colours' : palette.length ? `${colourHits} of ${palette.length} palette colours are your favourites` : 'No palette listed yet'
    },
    {
      key: 'host', label: 'Instructor rating', max: 15,
      points: host && host.ratingCount ? Math.round((host.ratingAvg / 5) * 15) : 9,
      detail: host && host.ratingCount ? `${host.ratingAvg.toFixed(1)} from ${host.ratingCount} review${host.ratingCount === 1 ? '' : 's'}` : 'New instructor — neutral starting score'
    },
    {
      key: 'stations', label: 'Stations still open', max: 10,
      points: session.stationsTotal ? Math.round((session.stationsLeft / session.stationsTotal) * 10) : 0,
      detail: `${session.stationsLeft} of ${session.stationsTotal} stations left`
    }
  ];
  const score = factors.reduce((s, f) => s + f.points, 0);
  return { score, factors };
}
module.exports = { fitScore };
