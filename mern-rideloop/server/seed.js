const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Ride = require('./models/Ride');
const Booking = require('./models/Booking');
const Review = require('./models/Review');
const { addDays, isoDay } = require('./lib/ride');

const PASS = 'RideLoop123!';

function dayOffset(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return addDays(d, n);
}

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash(PASS, 10);
  const [demo, driver, simran, dev, ada, priya, arjun, meera, kabir] = await User.create([
    { name: 'Demo Rider', email: 'rider@rideloop.example', passwordHash: hash, role: 'rider', homeBase: 'Unnao' },
    { name: 'Demo Driver', email: 'driver@rideloop.example', passwordHash: hash, role: 'driver', homeBase: 'Unnao' },
    { name: 'Simran Driver', email: 'simran@rideloop.example', passwordHash: hash, role: 'driver', homeBase: 'Lucknow' },
    { name: 'Dev Driver', email: 'dev@rideloop.example', passwordHash: hash, role: 'driver', homeBase: 'Kanpur' },
    { name: 'Ada Admin', email: 'admin@rideloop.example', passwordHash: hash, role: 'admin', homeBase: 'Unnao' },
    { name: 'Priya Rider', email: 'priya@rideloop.example', passwordHash: hash, role: 'rider', homeBase: 'Lucknow' },
    { name: 'Arjun Rider', email: 'arjun@rideloop.example', passwordHash: hash, role: 'rider', homeBase: 'Kanpur' },
    { name: 'Meera Rider', email: 'meera@rideloop.example', passwordHash: hash, role: 'rider', homeBase: 'Unnao' },
    { name: 'Kabir Rider', email: 'kabir@rideloop.example', passwordHash: hash, role: 'rider', homeBase: 'Lucknow' }
  ]);

  const rides = await Ride.create([
    { driver: driver._id, origin: 'Unnao', destination: 'Lucknow', stops: ['Shuklaganj', 'Bani'], date: dayOffset(1), departureTime: '08:00', seatsTotal: 3, seatsLeft: 3, pricePerSeat: 120, vehicle: 'Maruti Swift · UP32 AB 1234', distanceKm: 42, co2PerSeatKg: 6.2, recurring: 'Weekdays', description: 'Morning office run to Hazratganj. Pickup from Unnao bus stand or Shuklaganj crossing.' },
    { driver: simran._id, origin: 'Kanpur', destination: 'Lucknow', stops: ['Bithoor'], date: dayOffset(1), departureTime: '08:30', seatsTotal: 4, seatsLeft: 4, pricePerSeat: 150, vehicle: 'Hyundai i20 · UP78 CD 5678', distanceKm: 90, co2PerSeatKg: 9.8, recurring: 'Weekdays', description: 'Daily Kanpur–Lucknow commute, drops at Gomti Nagar and Hazratganj.' },
    { driver: dev._id, origin: 'Lucknow', destination: 'Delhi', stops: ['Unnao', 'Kanpur', 'Etawah'], date: dayOffset(2), departureTime: '06:00', seatsTotal: 3, seatsLeft: 3, pricePerSeat: 650, vehicle: 'Maruti Ertiga · UP32 EF 9012', distanceKm: 555, co2PerSeatKg: 11.5, recurring: 'One-off', description: 'Early Lucknow–Delhi run via the expressway. Luggage space for one bag per seat.' },
    { driver: driver._id, origin: 'Unnao', destination: 'Kanpur', stops: [], date: dayOffset(1), departureTime: '09:15', seatsTotal: 2, seatsLeft: 2, pricePerSeat: 90, vehicle: 'Maruti Swift · UP32 AB 1234', distanceKm: 55, co2PerSeatKg: 5.1, recurring: 'Weekdays', description: 'Non-stop Unnao to Kanpur, drops at Kakadeo and IIT gate.' },
    { driver: simran._id, origin: 'Lucknow', destination: 'Varanasi', stops: ['Raebareli', 'Pratapgarh'], date: dayOffset(3), departureTime: '07:00', seatsTotal: 4, seatsLeft: 4, pricePerSeat: 420, vehicle: 'Hyundai i20 · UP78 CD 5678', distanceKm: 320, co2PerSeatKg: 10.8, recurring: 'One-off', description: 'Weekend Varanasi run, drops at Cantt and BHU gate.' },
    { driver: dev._id, origin: 'Kanpur', destination: 'Unnao', stops: [], date: dayOffset(1), departureTime: '18:00', seatsTotal: 1, seatsLeft: 1, pricePerSeat: 80, vehicle: 'Maruti Ertiga · UP32 EF 9012', distanceKm: 55, co2PerSeatKg: 4.9, recurring: 'Weekdays', description: 'Evening return, non-stop. One seat left in the Ertiga.' },
    { driver: simran._id, origin: 'Lucknow', destination: 'Agra', stops: ['Kannauj', 'Etawah'], date: dayOffset(4), departureTime: '06:30', seatsTotal: 3, seatsLeft: 3, pricePerSeat: 550, vehicle: 'Hyundai i20 · UP78 CD 5678', distanceKm: 335, co2PerSeatKg: 10.2, recurring: 'One-off', description: 'Taj run at dawn, back the same evening. Drops at Agra Cantt.' },
    { driver: driver._id, origin: 'Unnao', destination: 'Lucknow', stops: ['Shuklaganj'], date: dayOffset(1), departureTime: '17:30', seatsTotal: 4, seatsLeft: 4, pricePerSeat: 110, vehicle: 'Maruti Swift · UP32 AB 1234', distanceKm: 42, co2PerSeatKg: 6.0, recurring: 'Weekdays', description: 'Evening return from Lucknow, pickup from Hazratganj metro station.' }
  ]);
  const byRoute = Object.fromEntries(rides.map((r) => [`${r.origin}→${r.destination}@${r.departureTime}`, r]));

  // Seeded bookings also decrement the ride's seatsLeft, so the seat
  // pills agree with the bookings list.
  async function seedBooking(key, user, seats, status, pickupPoint) {
    const ride = byRoute[key];
    const booking = await Booking.create({
      ride: ride._id, user: user._id, seats, pickupPoint: pickupPoint || ride.origin,
      total: ride.pricePerSeat * seats, status
    });
    await Ride.updateOne({ _id: ride._id }, { $inc: { seatsLeft: -seats } });
    return booking;
  }
  await seedBooking('Unnao→Lucknow@08:00', demo, 1, 'booked', 'Unnao bus stand');
  await seedBooking('Kanpur→Lucknow@08:30', priya, 2, 'confirmed', 'Kanpur Central');
  await seedBooking('Lucknow→Delhi@06:00', arjun, 1, 'booked', 'Hazratganj');
  await seedBooking('Unnao→Kanpur@09:15', meera, 1, 'completed', 'Unnao bus stand');

  const reviews = await Review.create([
    { ride: byRoute['Unnao→Lucknow@08:00']._id, user: priya._id, rating: 5, comment: 'On time to the minute, and the Swift is spotless. My daily ride now.' },
    { ride: byRoute['Unnao→Lucknow@08:00']._id, user: arjun._id, rating: 5, comment: 'Smooth drive, fair fare, good music. Booked again for next week.' },
    { ride: byRoute['Kanpur→Lucknow@08:30']._id, user: meera._id, rating: 4, comment: 'Comfortable car and a calm driver. One stop added ten minutes.' },
    { ride: byRoute['Lucknow→Delhi@06:00']._id, user: kabir._id, rating: 4, comment: 'Left at six sharp, reached Delhi by noon. Worth every rupee.' },
    { ride: byRoute['Unnao→Kanpur@09:15']._id, user: priya._id, rating: 5, comment: 'Non-stop and exactly as listed. The cheapest way to Kanpur.' }
  ]);
  // Recompute the stored rating averages from the seeded reviews.
  for (const ride of rides) {
    const mine = reviews.filter((r) => r.ride.toString() === ride._id.toString());
    if (mine.length) {
      await Ride.updateOne({ _id: ride._id }, {
        ratingAvg: Math.round((mine.reduce((s, r) => s + r.rating, 0) / mine.length) * 10) / 10,
        ratingCount: mine.length
      });
    }
  }
  console.log(`Seeded demo data (9 users, 8 rides, 4 bookings, 5 reviews) — today is ${isoDay(new Date())}`);
  return true;
}
module.exports = seed;
