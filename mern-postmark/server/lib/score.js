// Transparent 0-100 Match Score. Every factor is shown to the user and the
// factors always sum to the score. Viewer-aware: a signed-in member is
// scored on their own interests, languages and region; a guest gets the
// neutral midpoint on the personal factors, labelled as such.
function matchScore(exchange, host, viewer) {
  const interests = (viewer && viewer.interests) || [];
  const languages = (viewer && viewer.languages) || [];
  const themeHit = interests.some((i) => i.toLowerCase() === String(exchange.theme).toLowerCase());
  const langHit = languages.some((l) => l.toLowerCase() === String(exchange.language).toLowerCase());
  const regionHit = viewer && viewer.region && viewer.region.toLowerCase() === String(exchange.region).toLowerCase();
  const factors = [
    {
      key: 'theme', label: 'Theme affinity', max: 30,
      points: !viewer ? 15 : themeHit ? 30 : 6,
      detail: !viewer ? 'Sign in to score against your interests' : themeHit ? `“${exchange.theme}” is one of your interests` : `“${exchange.theme}” is new to you`
    },
    {
      key: 'language', label: 'Language', max: 20,
      points: !viewer ? 10 : langHit ? 20 : 4,
      detail: !viewer ? 'Sign in to score against your languages' : langHit ? `You write in ${exchange.language}` : `Cards are written in ${exchange.language}`
    },
    {
      key: 'region', label: 'Region', max: 20,
      points: !viewer ? 10 : regionHit ? 20 : 8,
      detail: !viewer ? 'Sign in to score against your region' : regionHit ? `Same region (${exchange.region}) — short postal hop` : `Cards travel to ${exchange.region}`
    },
    {
      key: 'host', label: 'Host rating', max: 20,
      points: host && host.ratingCount ? Math.round((host.ratingAvg / 5) * 20) : 12,
      detail: host && host.ratingCount ? `${host.ratingAvg.toFixed(1)} from ${host.ratingCount} review${host.ratingCount === 1 ? '' : 's'}` : 'New host — neutral starting score'
    },
    {
      key: 'slots', label: 'Slots still open', max: 10,
      points: exchange.slotsTotal ? Math.round((exchange.slotsLeft / exchange.slotsTotal) * 10) : 0,
      detail: `${exchange.slotsLeft} of ${exchange.slotsTotal} slots left`
    }
  ];
  const score = factors.reduce((s, f) => s + f.points, 0);
  return { score, factors };
}
module.exports = { matchScore };
