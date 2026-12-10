// Ride maths for RideLoop: the transparent 0-100 Ride Score.
// Every factor is computed from real stored ride data, and the factor
// points always sum exactly to the score.
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function isoDay(date) { return new Date(date).toISOString().slice(0, 10); }

// Ride Score, 0-100. Factors (max in brackets):
//  driver rating (30), price vs the median seat fare (25),
//  seats still free (15), direct route (15), green saving (15).
function rideScore(ride, medianPrice) {
  const rating = Math.round(((ride.ratingAvg || 0) / 5) * 30);
  const price = medianPrice > 0
    ? Math.round(Math.max(0, (medianPrice - ride.pricePerSeat) / medianPrice) * 25)
    : 0;
  const seats = ride.seatsTotal > 0
    ? Math.round((ride.seatsLeft / ride.seatsTotal) * 15)
    : 0;
  const stops = Array.isArray(ride.stops) ? ride.stops.length : 0;
  const direct = Math.max(0, 15 - stops * 3);
  const green = Math.round((Math.min(ride.co2PerSeatKg || 0, 12) / 12) * 15);
  const factors = [
    { key: 'rating', label: 'Driver rating', points: rating, max: 30, detail: `${(ride.ratingAvg || 0).toFixed(1)} / 5 from ${ride.ratingCount || 0} review${ride.ratingCount === 1 ? '' : 's'}` },
    { key: 'price', label: 'Price vs median', points: price, max: 25, detail: `₹${ride.pricePerSeat.toLocaleString('en-IN')} a seat vs ₹${Math.round(medianPrice).toLocaleString('en-IN')} median` },
    { key: 'seats', label: 'Seats still free', points: seats, max: 15, detail: `${ride.seatsLeft} of ${ride.seatsTotal} seats free` },
    { key: 'direct', label: 'Direct route', points: direct, max: 15, detail: stops === 0 ? 'Non-stop — straight there' : `${stops} stop${stops === 1 ? '' : 's'} on the way: ${ride.stops.join(', ')}` },
    { key: 'green', label: 'Green saving', points: green, max: 15, detail: `About ${(ride.co2PerSeatKg || 0).toFixed(1)} kg CO₂ saved per seat vs driving alone` }
  ];
  const score = factors.reduce((s, f) => s + f.points, 0);
  return { score, factors };
}

module.exports = { rideScore, addDays, isoDay };
