// Repairer match: skill overlap (50), current workload (30), trust (20).
// Returns { score, factors } so the desk can show why this repairer fits.
function repairMatch(repairer, { skillNeeded, openJobs = 0, trust = 50 }) {
  const skills = repairer.skills || [];
  const skillPts = skillNeeded && skills.some(s => s.toLowerCase() === String(skillNeeded).toLowerCase()) ? 50
    : skillNeeded && skills.length ? 20 : 30;
  const loadPts = Math.max(0, 30 - openJobs * 10);
  const trustPts = Math.round(20 * trust / 100);
  const score = Math.min(100, skillPts + loadPts + trustPts);
  return { score, factors: [
    { name: 'Skill match', points: skillPts, max: 50, detail: skillNeeded ? (skills.join(', ') || 'no skills listed') : 'No skill specified' },
    { name: 'Workload', points: loadPts, max: 30, detail: `${openJobs} open repair job(s)` },
    { name: 'Trust', points: trustPts, max: 20, detail: `Trust score ${trust}` }
  ] };
}
module.exports = { repairMatch };
