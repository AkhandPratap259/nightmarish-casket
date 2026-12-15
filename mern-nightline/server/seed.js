const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Departure = require('./models/Departure');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

// Departure dates are computed relative to seed time, so the overnight
// timetable never goes stale: every seeded train leaves a few nights ahead.
const at = (days, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
};
const ALL_BERTHS = ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper'];

async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('demo1234', 10);
  const [member, conductor, conductor2, admin, rina] = await User.create([
    { name: 'Demo Member', email: 'member@nightline.example', passwordHash: hash, role: 'member', city: 'Unnao', preferredBerth: 'Lower', preferredWindow: 'evening', comfortMinutes: 720 },
    { name: 'Ravi Menon', email: 'conductor@nightline.example', passwordHash: hash, role: 'conductor', city: 'Delhi', preferredBerth: 'Lower', preferredWindow: 'evening', comfortMinutes: 900, ratingAvg: 5, ratingCount: 1 },
    { name: 'Sana Iqbal', email: 'sana@nightline.example', passwordHash: hash, role: 'conductor', city: 'Mumbai', preferredBerth: 'Side Lower', preferredWindow: 'late-night', comfortMinutes: 840, ratingAvg: 4, ratingCount: 1 },
    { name: 'Ada Admin', email: 'admin@nightline.example', passwordHash: hash, role: 'admin', city: 'Delhi', preferredBerth: 'Lower', preferredWindow: 'evening', comfortMinutes: 720 },
    { name: 'Rina Reader', email: 'rina@nightline.example', passwordHash: hash, role: 'member', city: 'Lucknow', preferredBerth: 'Upper', preferredWindow: 'late-night', comfortMinutes: 600 }
  ]);
  const rows = [
    { conductor: conductor._id, title: 'Pink City Night Mail', trainName: 'Nightline 12915', fromCity: 'Delhi', toCity: 'Jaipur', coachType: 'AC 3-Tier', berthTypes: ALL_BERTHS, departsAt: at(3, 19, 0), durationMinutes: 330, berthsTotal: 64, berthsLeft: 41, priceInr: 945, description: 'Evening departure, lights dimmed after Gurgaon, Jaipur before breakfast. Blanket, sheet and a pillow at every berth.' },
    { conductor: conductor2._id, title: 'Deccan Overnight Sleeper', trainName: 'Nightline 12931', fromCity: 'Mumbai', toCity: 'Ahmedabad', coachType: 'Sleeper', berthTypes: ['Lower', 'Middle', 'Upper'], departsAt: at(4, 21, 30), durationMinutes: 540, berthsTotal: 72, berthsLeft: 58, priceInr: 565, description: 'The classic west-coast night run: board late, sleep through Surat and Vadodara, wake on the Sabarmati approach.' },
    { conductor: conductor._id, title: 'Cauvery Night Express', trainName: 'Nightline 12658', fromCity: 'Bengaluru', toCity: 'Chennai', coachType: 'AC 2-Tier', berthTypes: ['Lower', 'Upper', 'Side Lower'], departsAt: at(5, 22, 15), durationMinutes: 420, berthsTotal: 48, berthsLeft: 30, priceInr: 1240, description: 'Curtained bays and reading lights down the ghats, Chennai Central with the first filter coffee of the day.' },
    { conductor: conductor2._id, title: 'Gomti Night Mail', trainName: 'Nightline 14229', fromCity: 'Lucknow', toCity: 'Delhi', coachType: 'Sleeper', berthTypes: ['Lower', 'Middle', 'Upper', 'Side Upper'], departsAt: at(2, 20, 45), durationMinutes: 600, berthsTotal: 72, berthsLeft: 12, priceInr: 495, description: 'A busy berth chart on this one: the Awadh overnight into Delhi, chai sellers at Kanpur around midnight.' },
    { conductor: conductor._id, title: 'Kacheguda Night Link', trainName: 'Nightline 12785', fromCity: 'Hyderabad', toCity: 'Bengaluru', coachType: 'AC 3-Tier', berthTypes: ALL_BERTHS, departsAt: at(6, 18, 30), durationMinutes: 720, berthsTotal: 64, berthsLeft: 64, priceInr: 1115, description: 'Twelve hours end to end with a fresh chart: dinner at Raichur, a full night of sleep, Bengaluru by dawn.' },
    { conductor: conductor2._id, title: 'Ganga Night Sleeper', trainName: 'Nightline 13047', fromCity: 'Kolkata', toCity: 'Patna', coachType: 'Sleeper', berthTypes: ['Middle', 'Upper'], departsAt: at(7, 23, 5), durationMinutes: 780, berthsTotal: 72, berthsLeft: 66, priceInr: 430, description: 'A late, long night up the Ganga plain. Only middle and upper berths are charted on this coach.' },
    { conductor: conductor._id, title: 'Konkan First Night', trainName: 'Nightline 10111', fromCity: 'Pune', toCity: 'Madgaon', coachType: 'First', berthTypes: ['Lower', 'Upper'], departsAt: at(9, 19, 20), durationMinutes: 660, berthsTotal: 24, berthsLeft: 9, priceInr: 2890, description: 'First-class coupes down the Konkan coast: sea air at Ratnagiri, Madgaon before the Goan morning rush.' },
    { conductor: conductor2._id, title: 'Malwa Evening Link', trainName: 'Nightline 19303', fromCity: 'Indore', toCity: 'Bhopal', coachType: 'AC 3-Tier', berthTypes: ['Lower', 'Upper', 'Side Lower'], departsAt: at(3, 17, 40), durationMinutes: 240, berthsTotal: 64, berthsLeft: 50, priceInr: 620, description: 'A short evening hop across the Malwa plateau: board after work, berth made up by Ujjain, Bhopal by bedtime.' }
  ];
  const departures = await Departure.create(rows);
  await Booking.create([
    { departure: departures[0]._id, member: member._id, status: 'booked', berthType: 'Lower', scoreAtBooking: 96, totalInr: departures[0].priceInr },
    { departure: departures[4]._id, member: member._id, status: 'checked-in', berthType: 'Lower', scoreAtBooking: 92, totalInr: departures[4].priceInr },
    { departure: departures[6]._id, member: member._id, status: 'arrived', berthType: 'Lower', scoreAtBooking: 88, totalInr: departures[6].priceInr },
    { departure: departures[1]._id, member: rina._id, status: 'arrived', berthType: 'Upper', scoreAtBooking: 81, totalInr: departures[1].priceInr }
  ]);
  await Review.create([
    { departure: departures[6]._id, member: member._id, rating: 5, comment: 'Coupe was quiet, berth made before Ratnagiri, arrived rested.' },
    { departure: departures[1]._id, member: rina._id, rating: 4, comment: 'Slept through Surat. Chart was pinned up on time.' }
  ]);
  return true;
}
module.exports = seed;
