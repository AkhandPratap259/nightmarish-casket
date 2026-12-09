// Sky maths for StarCamp: real moon-phase arithmetic (synodic cycle) and the
// transparent 0-100 Sky & Stay score. Every factor is computed from real
// stored data, and the factor points always sum exactly to the score.
const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14, 0);

function moonPhase(date = new Date()) {
  const days = (date.getTime() - KNOWN_NEW_MOON) / 86400000;
  const phase = ((days / SYNODIC_DAYS) % 1 + 1) % 1; // 0 = new, 0.5 = full
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  let name = 'New Moon';
  if (phase < 0.03 || phase > 0.97) name = 'New Moon';
  else if (phase < 0.22) name = 'Waxing Crescent';
  else if (phase < 0.28) name = 'First Quarter';
  else if (phase < 0.47) name = 'Waxing Gibbous';
  else if (phase < 0.53) name = 'Full Moon';
  else if (phase < 0.72) name = 'Waning Gibbous';
  else if (phase < 0.78) name = 'Last Quarter';
  else name = 'Waning Crescent';
  return { phase: Math.round(phase * 1000) / 1000, illumination: Math.round(illumination * 100) / 100, name };
}

// Bortle scale: 1 = pristine dark sky, 9 = inner-city sky.
function bortleLabel(b) {
  if (b <= 1) return 'Bortle 1 — pristine';
  if (b <= 2) return 'Bortle 2 — truly dark';
  if (b <= 3) return 'Bortle 3 — rural sky';
  if (b <= 4) return 'Bortle 4 — rural/suburban';
  if (b <= 5) return 'Bortle 5 — suburban';
  if (b <= 6) return 'Bortle 6 — bright suburban';
  if (b <= 7) return 'Bortle 7 — suburban/urban';
  if (b <= 8) return 'Bortle 8 — city sky';
  return 'Bortle 9 — inner city';
}

// Sky & Stay score, 0-100. Factors (max in brackets):
//  darkness from the Bortle scale (35), moon tonight (25), elevation (15),
//  distance from the nearest city's glow (15), value vs the median site (10).
function skyScore(site, moonIllumination, medianPrice) {
  const darkness = Math.round(((9 - site.bortle) / 8) * 35);
  const moon = Math.round((1 - moonIllumination) * 25);
  const elevation = Math.round((Math.min(site.elevationM, 3000) / 3000) * 15);
  const distance = Math.round((Math.min(site.distanceFromCityKm, 200) / 200) * 15);
  const value = medianPrice > 0
    ? Math.round(Math.max(0, (medianPrice - site.pricePerNight) / medianPrice) * 10)
    : 0;
  const factors = [
    { key: 'darkness', label: 'Darkness', points: darkness, max: 35, detail: `${bortleLabel(site.bortle)} — ${(9 - site.bortle)}/8 of the scale` },
    { key: 'moon', label: 'Moon tonight', points: moon, max: 25, detail: `${Math.round(moonIllumination * 100)}% illuminated — darker is better` },
    { key: 'elevation', label: 'Elevation', points: elevation, max: 15, detail: `${site.elevationM.toLocaleString('en-IN')} m above sea level` },
    { key: 'distance', label: 'Away from city glow', points: distance, max: 15, detail: `${site.distanceFromCityKm} km from the nearest city` },
    { key: 'value', label: 'Value vs median', points: value, max: 10, detail: `₹${site.pricePerNight.toLocaleString('en-IN')} vs ₹${Math.round(medianPrice).toLocaleString('en-IN')} median` }
  ];
  const score = factors.reduce((s, f) => s + f.points, 0);
  return { score, factors };
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function isoDay(date) { return new Date(date).toISOString().slice(0, 10); }

module.exports = { moonPhase, bortleLabel, skyScore, addDays, isoDay };
