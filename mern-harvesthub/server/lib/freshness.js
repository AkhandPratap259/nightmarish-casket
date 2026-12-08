// Transparent 0-100 Freshness & Value score for a produce box, factor by
// factor. Every input is real data from the box and its farm — nothing is
// invented. `refDate` defaults to today so the recency factor is honest
// whenever the score is computed.
function daysBetween(a, b) {
  const d1 = new Date(a + 'T00:00:00');
  const d2 = new Date(b + 'T00:00:00');
  return Math.round((d2 - d1) / 86400000);
}
function computeFreshness(box, farm, refDate) {
  const today = refDate || new Date().toISOString().slice(0, 10);
  const factors = [];
  // 1. Harvest recency (35) — the fresher the pick, the higher the score.
  const age = Math.max(0, daysBetween(box.harvestDate, today));
  const recencyPoints = age <= 0 ? 35 : age === 1 ? 30 : age === 2 ? 24 : age === 3 ? 17 : age === 4 ? 10 : 5;
  factors.push({ key: 'recency', label: 'Harvest recency', max: 35, points: recencyPoints, detail: `Picked ${age === 0 ? 'today' : `${age} day${age === 1 ? '' : 's'} ago`} (${box.harvestDate})` });
  // 2. Distance from farm (25) — fewer kilometres, fewer hours in transit.
  const km = farm ? farm.distanceKm : 999;
  const distancePoints = km <= 10 ? 25 : km <= 25 ? 20 : km <= 50 ? 14 : km <= 100 ? 8 : 4;
  factors.push({ key: 'distance', label: 'Farm distance', max: 25, points: distancePoints, detail: farm ? `${farm.name} is ${km} km away` : 'Farm distance unknown' });
  // 3. Seasonality (20) — the share of items that are in season right now.
  const items = box.items || [];
  const inSeason = items.filter((i) => i.inSeason).length;
  const seasonPoints = items.length ? Math.round((inSeason / items.length) * 20) : 0;
  factors.push({ key: 'season', label: 'In-season share', max: 20, points: seasonPoints, detail: items.length ? `${inSeason} of ${items.length} items in season` : 'No items listed' });
  // 4. Price vs the local market (20) — cheaper than the mandi rate scores.
  const ratio = box.marketPrice > 0 ? box.price / box.marketPrice : 1;
  const pricePoints = ratio <= 0.8 ? 20 : ratio <= 0.9 ? 16 : ratio <= 1.0 ? 12 : ratio <= 1.1 ? 7 : 3;
  factors.push({ key: 'price', label: 'Price vs market', max: 20, points: pricePoints, detail: box.marketPrice > 0 ? `₹${box.price} vs ₹${box.marketPrice} at the local market (${Math.round(ratio * 100)}%)` : 'No market price to compare' });
  const score = Math.min(100, factors.reduce((s, f) => s + f.points, 0));
  const verdict = score >= 85 ? 'Peak freshness — pick of the week' : score >= 70 ? 'Fresh and fairly priced' : score >= 50 ? 'Decent, with a trade-off or two' : 'Stale or pricey for what it is';
  return { score, factors, verdict };
}
module.exports = { computeFreshness, daysBetween };
