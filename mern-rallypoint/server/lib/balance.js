// Transparent 0-100 team-balance score, factor by factor.
// A lineup is an array of { player: {skill, stamina, experience, position}, position }.
const POSITIONS = {
  football5: ['GK', 'DF', 'DF', 'MF', 'FW'],
  basketball: ['PG', 'SG', 'SF', 'PF', 'C'],
  badminton: ['P1', 'P2'],
  tennis: ['P1', 'P2'],
  cricket: ['BAT', 'BAT', 'WK', 'BOWL', 'ALL']
};
function stddev(values) {
  if (!values.length) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((s, v) => s + (v - mean) * (v - mean), 0) / values.length);
}
function computeBalance(lineup, sport) {
  const required = POSITIONS[sport] || [];
  const players = (lineup || []).map((l) => l.player).filter(Boolean);
  const factors = [];
  // 1. Skill spread (40) — a tight spread means nobody carries or drags the side.
  const skills = players.map((p) => p.skill || 0);
  const sd = stddev(skills);
  const spreadPoints = players.length < 2 ? 0 : Math.max(0, Math.round(40 - Math.min(40, sd * 1.6)));
  factors.push({ key: 'spread', label: 'Skill spread', max: 40, points: spreadPoints, detail: players.length < 2 ? 'Need at least 2 players to judge a spread' : `Skill spread (std dev) ${sd.toFixed(1)} across ${players.length} players` });
  // 2. Position coverage (25) — every required slot filled, counting
  // duplicates (a 5-a-side side needs two defenders, not one).
  const requiredCounts = {};
  required.forEach((p) => { requiredCounts[p] = (requiredCounts[p] || 0) + 1; });
  const assignedCounts = {};
  (lineup || []).forEach((l) => { assignedCounts[l.position] = (assignedCounts[l.position] || 0) + 1; });
  let covered = 0;
  Object.entries(requiredCounts).forEach(([p, n]) => { covered += Math.min(assignedCounts[p] || 0, n); });
  const missing = Object.entries(requiredCounts).flatMap(([p, n]) => {
    const m = n - Math.min(assignedCounts[p] || 0, n);
    return m > 0 ? Array(m).fill(p) : [];
  });
  const coverPoints = required.length ? Math.round((covered / required.length) * 25) : 0;
  factors.push({ key: 'coverage', label: 'Position coverage', max: 25, points: coverPoints, detail: required.length ? `${covered} of ${required.length} slots filled (${missing.join(', ') || 'all covered'})` : 'No positions defined for this sport' });
  // 3. Stamina (20) — a side that can still run in the last ten minutes.
  const avgStamina = players.length ? players.reduce((s, p) => s + (p.stamina || 0), 0) / players.length : 0;
  const staminaPoints = players.length ? Math.round(Math.min(20, (avgStamina / 60) * 20)) : 0;
  factors.push({ key: 'stamina', label: 'Stamina', max: 20, points: staminaPoints, detail: players.length ? `Average stamina ${avgStamina.toFixed(0)} / 100` : 'No players yet' });
  // 4. Experience mix (15) — veterans steady the side, rookies keep it fresh.
  const exps = new Set(players.map((p) => p.experience));
  const mixPoints = !players.length ? 0 : (exps.has('veteran') && exps.has('rookie') ? 15 : (exps.has('veteran') || exps.has('rookie') ? 10 : 7));
  factors.push({ key: 'mix', label: 'Experience mix', max: 15, points: mixPoints, detail: !players.length ? 'No players yet' : `Experience on the side: ${[...exps].join(', ')}` });
  const score = Math.min(100, factors.reduce((s, f) => s + f.points, 0));
  const verdict = score >= 80 ? 'A well-balanced side' : score >= 60 ? 'Solid, with a gap or two' : score >= 40 ? 'Patchy — fix the weakest factor' : 'A lopsided side';
  return { score, factors, verdict };
}
// Snake-draft split: sort by skill, deal alternately so the two squads
// end up as close as possible. Returns { squads, fairness } where fairness
// is 100 minus twice the gap between the squads' mean skills.
function autoSplit(players) {
  const sorted = [...players].sort((a, b) => (b.skill || 0) - (a.skill || 0));
  const a = [], b = [];
  sorted.forEach((p, i) => { (Math.floor(i / 2) % 2 === 0 ? (i % 2 === 0 ? a : b) : (i % 2 === 0 ? b : a)).push(p); });
  const mean = (xs) => (xs.length ? xs.reduce((s, p) => s + (p.skill || 0), 0) / xs.length : 0);
  const gap = Math.abs(mean(a) - mean(b));
  return { squads: [a, b], fairness: Math.max(0, Math.round(100 - gap * 2)), gap: Math.round(gap * 10) / 10 };
}
module.exports = { POSITIONS, computeBalance, autoSplit };
