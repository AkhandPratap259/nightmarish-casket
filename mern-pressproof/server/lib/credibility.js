// Transparent credibility engine for PressProof.
// A story's score (0-100) is computed from its evidence, never stored as a
// magic number: every point is explained by a factor the reader can see.
const SOURCE_WEIGHTS = {
  'primary-document': 30,
  'official-statement': 25,
  'expert': 20,
  eyewitness: 18,
  'secondary-report': 12,
  'social-post': 6
};

const SOURCE_LABELS = {
  'primary-document': 'Primary document',
  'official-statement': 'Official statement',
  expert: 'Expert source',
  eyewitness: 'Eyewitness account',
  'secondary-report': 'Secondary report',
  'social-post': 'Social post'
};

function credibility(evidence = [], editorConfirmed = false) {
  const supporting = evidence.filter((e) => e.stance === 'supporting');
  const contested = evidence.filter((e) => e.stance === 'contested');
  const factors = [];
  let score = 0;

  for (const item of supporting) {
    const w = SOURCE_WEIGHTS[item.sourceType] || 0;
    score += w;
    factors.push({ label: `${SOURCE_LABELS[item.sourceType] || item.sourceType}: ${item.label}`, points: w });
  }

  const types = new Set(supporting.map((e) => e.sourceType));
  if (types.size > 1) {
    const bonus = Math.min(15, (types.size - 1) * 5);
    score += bonus;
    factors.push({ label: `Source diversity — ${types.size} independent source types`, points: bonus });
  }

  if (supporting.length >= 2) {
    score += 10;
    factors.push({ label: 'Corroboration — two or more sources agree', points: 10 });
  }

  if (editorConfirmed) {
    score += 10;
    factors.push({ label: 'Editor confirmation — desk editor signed off', points: 10 });
  }

  for (const item of contested) {
    score -= 12;
    factors.push({ label: `Contested evidence: ${item.label}`, points: -12 });
  }

  score = Math.max(0, Math.min(100, score));
  const band = score >= 75 ? 'High confidence' : score >= 45 ? 'Medium confidence' : score >= 20 ? 'Low confidence' : 'Unverified';
  return { score, band, factors };
}

module.exports = { credibility, SOURCE_WEIGHTS, SOURCE_LABELS };
