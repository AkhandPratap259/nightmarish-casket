// Transparent match score between a musician and a gig, 0–100.
// Every factor is shown to the user, so the score can be explained
// factor by factor instead of presented as a black box.
// Weights: genre 35, fee 25, capacity 20, rating 20.
function computeMatch(musician, gig) {
  const factors = {};

  // Genre fit: exact genre match scores full marks; a musician with no
  // listed genres scores a neutral 50.
  if (!musician.genres || musician.genres.length === 0) {
    factors.genre = 50;
  } else if (musician.genres.includes(gig.genre)) {
    factors.genre = 100;
  } else {
    factors.genre = 30;
  }

  // Fee fit: the offered fee covers the musician's expected fee.
  const expected = musician.expectedFee || 0;
  if (expected <= 0) {
    factors.fee = 80;
  } else if (gig.feeOffered >= expected) {
    factors.fee = 100;
  } else {
    factors.fee = Math.max(10, Math.round((gig.feeOffered / expected) * 100));
  }

  // Capacity fit: the musician's typical audience against the room.
  // A room roughly the size of the act's usual crowd is ideal; a room
  // far too big or far too small scores lower.
  const audience = musician.typicalAudience || 120;
  const ratio = audience / Math.max(1, gig.capacity);
  if (ratio >= 0.4 && ratio <= 1.2) {
    factors.capacity = 100;
  } else if (ratio < 0.4) {
    factors.capacity = Math.max(25, Math.round((ratio / 0.4) * 100));
  } else {
    factors.capacity = Math.max(25, Math.round(100 - ((ratio - 1.2) * 60)));
  }

  // Rating: the musician's average rating, 0–5 stars scaled to 0–100.
  // An unrated act scores a neutral 50 rather than being punished.
  factors.rating = musician.ratingCount > 0
    ? Math.round((musician.ratingAvg / 5) * 100)
    : 50;

  const score = Math.round(
    factors.genre * 0.35
    + factors.fee * 0.25
    + factors.capacity * 0.20
    + factors.rating * 0.20
  );

  return { score, factors };
}

module.exports = { computeMatch };
