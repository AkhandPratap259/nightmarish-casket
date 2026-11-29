// Real astronomy maths used by the visibility engine.
// Moon phase: synodic cycle, new-moon epoch 2000-01-06 18:14 UTC, 29.530588853 days.
const SYNODIC_DAYS = 29.530588853;
const NEW_MOON_EPOCH = Date.UTC(2000, 0, 6, 18, 14, 0);

function moonInfo(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  let age = ((safe.getTime() - NEW_MOON_EPOCH) / 86400000) % SYNODIC_DAYS;
  if (age < 0) age += SYNODIC_DAYS;
  const phase = age / SYNODIC_DAYS; // 0 = new, 0.5 = full
  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100);
  let phaseName = 'New Moon';
  if (phase < 0.03 || phase > 0.97) phaseName = 'New Moon';
  else if (phase < 0.22) phaseName = 'Waxing Crescent';
  else if (phase < 0.28) phaseName = 'First Quarter';
  else if (phase < 0.47) phaseName = 'Waxing Gibbous';
  else if (phase < 0.53) phaseName = 'Full Moon';
  else if (phase < 0.72) phaseName = 'Waning Gibbous';
  else if (phase < 0.78) phaseName = 'Last Quarter';
  else phaseName = 'Waning Crescent';
  return { date: safe.toISOString().slice(0, 10), ageDays: Math.round(age * 10) / 10, illumination, phaseName, phase: Math.round(phase * 1000) / 1000 };
}

function monthDistance(bestMonth, dateMonth) {
  const diff = Math.abs(bestMonth - dateMonth);
  return Math.min(diff, 12 - diff);
}

// Score 0-100: brightness (magnitude) + season (best month) + moon darkness.
// Faint objects suffer most from moonlight; bright planets/stars suffer least.
function visibilityScore(obj, dateInput, lat) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const moon = moonInfo(d);
  const month = d.getUTCMonth() + 1;
  const mag = typeof obj.magnitude === 'number' ? obj.magnitude : 5;
  // Magnitude component: mag -1.5 -> ~45 pts, mag 3 -> ~35, mag 8.8 -> ~12.
  const magScore = Math.max(4, Math.min(45, 45 - (mag + 1.5) * 4.2));
  // Season component: best month = 30, each month away loses 5.
  const seasonScore = Math.max(0, 30 - monthDistance(obj.bestMonth || month, month) * 5);
  // Moon component: faint objects lose up to 25 pts at full moon; bright ones lose up to 8.
  const faintness = Math.max(0, Math.min(1, (mag - 1) / 7));
  const moonPenalty = (moon.illumination / 100) * (8 + faintness * 17);
  const moonScore = Math.max(0, 25 - moonPenalty);
  // Latitude: objects far south are harder from northern latitudes and vice versa.
  let latScore = 0;
  if (typeof lat === 'number' && !Number.isNaN(lat)) {
    const dec = typeof obj.decDeg === 'number' ? obj.decDeg : 0;
    const diff = Math.abs(lat - dec);
    latScore = diff <= 60 ? 0 : -Math.min(10, (diff - 60) / 3);
  }
  const score = Math.max(0, Math.min(100, Math.round(magScore + seasonScore + moonScore + latScore)));
  const reasons = [];
  if (monthDistance(obj.bestMonth || month, month) === 0) reasons.push('Best viewing month');
  else if (monthDistance(obj.bestMonth || month, month) <= 2) reasons.push('Near its best viewing month');
  else reasons.push('Outside its best viewing season');
  if (moon.illumination <= 25) reasons.push('Dark skies — little moonlight');
  else if (moon.illumination >= 75) reasons.push(moon.phaseName + ' — bright moonlight washes out faint objects');
  else reasons.push(moon.phaseName + ' (' + moon.illumination + '% lit)');
  if (mag <= 2) reasons.push('Very bright (mag ' + mag + ')');
  else if (mag >= 8) reasons.push('Faint (mag ' + mag + ') — needs dark skies and aperture');
  return { score, moonIllumination: moon.illumination, moonPhaseName: moon.phaseName, reason: reasons.join('; ') };
}

module.exports = { moonInfo, visibilityScore, SYNODIC_DAYS };
