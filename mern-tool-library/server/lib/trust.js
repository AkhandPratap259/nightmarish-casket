// Transparent 0-100 trust score. Every point is explained to the member:
// on-time returns (35), condition care (25), lending generosity (20),
// repair completions (10), and a cancellation penalty (up to -10).
// Inputs are real counts from the member's loans and repairs.
const CONDITION_POINTS = { excellent: 25, good: 18, fair: 10, damaged: 0 };
function trustScore({ loans = [], lentTools = 0, repairsFixed = 0 }) {
  const returned = loans.filter(l => ['returned', 'completed'].includes(l.status));
  const onTime = returned.filter(l => (l.lateDays || 0) === 0).length;
  const onTimePts = returned.length ? Math.round(35 * onTime / returned.length) : 17; // no history yet: half marks, stated
  const condPts = returned.length
    ? Math.round(returned.reduce((s, l) => s + (CONDITION_POINTS[l.conditionIn] ?? 18), 0) / returned.length)
    : 12;
  const lendPts = Math.min(20, lentTools * 4);
  const repairPts = Math.min(10, repairsFixed * 5);
  const cancelled = loans.filter(l => l.status === 'cancelled').length;
  const cancelPenalty = loans.length ? Math.min(10, Math.round(10 * cancelled / loans.length)) : 0;
  const score = Math.max(0, Math.min(100, onTimePts + condPts + lendPts + repairPts - cancelPenalty));
  return {
    score,
    factors: [
      { name: 'On-time returns', points: onTimePts, max: 35, detail: returned.length ? `${onTime} of ${returned.length} returned on time` : 'No returns yet — half marks' },
      { name: 'Condition care', points: condPts, max: 25, detail: returned.length ? `Average return condition across ${returned.length} loan(s)` : 'No returns yet — half marks' },
      { name: 'Lending generosity', points: lendPts, max: 20, detail: `${lentTools} tool(s) lent to the shed` },
      { name: 'Repairs completed', points: repairPts, max: 10, detail: `${repairsFixed} repair(s) completed` },
      { name: 'Cancellations', points: -cancelPenalty, max: 0, detail: `${cancelled} cancelled loan(s)` }
    ]
  };
}
module.exports = { trustScore };
