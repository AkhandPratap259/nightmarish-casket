const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Opportunity = require('./models/Opportunity');
const Shift = require('./models/Shift');
const Signup = require('./models/Signup');
const HoursEntry = require('./models/HoursEntry');
const Review = require('./models/Review');

// Demo accounts — password for all is Kindred123!
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('Kindred123!', 10);
  const day = 86400000;
  const hour = 3600000;
  const now = Date.now();
  const at = (days, h, m = 0) => {
    const d = new Date(now + days * day);
    d.setHours(h, m, 0, 0);
    return d;
  };

  const meera = await User.create({
    name: 'Meera Nair', email: 'organiser@kindred.example', passwordHash: hash,
    role: 'organiser', bio: 'Runs the riverside clean-ups and the reading room.',
    neighbourhood: 'Civil Lines', skills: ['Teaching', 'Organising', 'Fundraising'],
    causes: ['Environment', 'Education']
  });
  const arjun = await User.create({
    name: 'Arjun Verma', email: 'demo@kindred.example', passwordHash: hash,
    role: 'volunteer', bio: 'Weekend volunteer — gardens, drives, and carries heavy things.',
    neighbourhood: 'Civil Lines', skills: ['Gardening', 'Driving', 'First aid'],
    causes: ['Environment', 'Community'], hoursVerified: 5, shiftsAttended: 2,
    ratingAvg: 5, ratingCount: 2
  });
  const sana = await User.create({
    name: 'Sana Sheikh', email: 'sana@kindred.example', passwordHash: hash,
    role: 'volunteer', bio: 'Cooks for the community kitchen and tutors on Sundays.',
    neighbourhood: 'Sadar', skills: ['Cooking', 'Teaching', 'Translation'],
    causes: ['Food', 'Education'], hoursVerified: 6, shiftsAttended: 2
  });
  const rohan = await User.create({
    name: 'Rohan Gupta', email: 'rohan@kindred.example', passwordHash: hash,
    role: 'volunteer', bio: 'Sets up sound, Wi-Fi and spreadsheets for every camp.',
    neighbourhood: 'Sadar', skills: ['Tech help', 'Driving', 'Event setup'],
    causes: ['Health', 'Community'], hoursVerified: 4, shiftsAttended: 1, shiftsNoShow: 1,
    ratingAvg: 4, ratingCount: 1
  });
  const priya = await User.create({
    name: 'Priya Sharma', email: 'priya@kindred.example', passwordHash: hash,
    role: 'volunteer', bio: 'Animal shelter regular — dog walks and adoption days.',
    neighbourhood: 'Old City', skills: ['Animal care', 'Gardening', 'Photography'],
    causes: ['Animals', 'Environment'], hoursVerified: 3, shiftsAttended: 1,
    ratingAvg: 5, ratingCount: 1
  });
  const kabir = await User.create({
    name: 'Kabir Singh', email: 'kabir@kindred.example', passwordHash: hash,
    role: 'volunteer', bio: 'Coaches weekend football and helps at health camps.',
    neighbourhood: 'Civil Lines', skills: ['Sports coaching', 'First aid', 'Organising'],
    causes: ['Health', 'Community'], hoursVerified: 0, shiftsAttended: 0
  });
  await User.create({
    name: 'Kindred Admin', email: 'admin@kindred.example', passwordHash: hash,
    role: 'admin', bio: 'Kindred administrator.', neighbourhood: 'Civil Lines'
  });

  const opps = await Opportunity.create([
    {
      organiser: meera._id, title: 'Riverside Park Restoration', cause: 'Environment',
      description: 'We are bringing the riverside park back to life — clearing litter, planting native saplings and rebuilding the walking path. No experience needed; gloves, tools and chai are provided.',
      location: 'Riverside Park, near the old ghat', neighbourhood: 'Civil Lines',
      skillsNeeded: ['Gardening', 'Cleaning'], commitment: 'Saturdays, 3 hours', hue: 100
    },
    {
      organiser: meera._id, title: 'Weekend Reading Room', cause: 'Education',
      description: 'A free reading room for children from the neighbourhood. Volunteers read aloud, help with homework and run a small lending shelf of donated books.',
      location: 'Community Hall, Block C', neighbourhood: 'Sadar',
      skillsNeeded: ['Teaching', 'Mentoring'], commitment: 'Sundays, 2 hours', hue: 40
    },
    {
      organiser: meera._id, title: 'Community Kitchen Sundays', cause: 'Food',
      description: 'Cooking 120 meals every Sunday for families in the old city. Volunteers chop, cook, pack and serve. Food-handling guidance is given on the day.',
      location: 'Gurdwara Langar Hall', neighbourhood: 'Old City',
      skillsNeeded: ['Cooking', 'Organising'], commitment: 'Sundays, 4 hours', hue: 55
    },
    {
      organiser: meera._id, title: 'Shelter Dog Walking', cause: 'Animals',
      description: 'Daily walks and playtime for the dogs at the city shelter. Volunteers are paired with a dog that matches their experience, and a handler is always present.',
      location: 'City Animal Shelter', neighbourhood: 'Civil Lines',
      skillsNeeded: ['Animal care'], commitment: 'Flexible, 2 hours', hue: 80
    },
    {
      organiser: meera._id, title: 'Senior Companionship Visits', cause: 'Community',
      description: 'Weekly visits to elders living alone — conversation, a walk around the block, help with small errands, and a friendly face they look forward to.',
      location: 'Across Sadar', neighbourhood: 'Sadar',
      skillsNeeded: ['Counselling', 'Translation'], commitment: 'Weekdays, 2 hours', hue: 25
    },
    {
      organiser: meera._id, title: 'Free Health Check Camp', cause: 'Health',
      description: 'A monthly health camp with volunteer doctors — BP, sugar and eye screening for the neighbourhood. Non-medical volunteers run registration, queues and follow-up calls.',
      location: 'Primary Health Centre', neighbourhood: 'Civil Lines',
      skillsNeeded: ['First aid', 'Organising'], commitment: 'Monthly, 5 hours', hue: 15
    }
  ]);

  const mkShift = (opp, days, sh, eh, capacity, requiredSkills = [], notes = '') =>
    Shift.create({
      opportunity: opp._id, startsAt: at(days, sh), endsAt: at(days, eh),
      capacity, requiredSkills, notes
    });

  // Upcoming shifts.
  const s1 = await mkShift(opps[0], 2, 8, 11, 6, ['Gardening'], 'Meet at the main gate. Bring a water bottle.');
  const s2 = await mkShift(opps[0], 9, 8, 11, 6, ['Gardening', 'Cleaning']);
  const s3 = await mkShift(opps[1], 3, 10, 12, 4, ['Teaching'], 'Books for ages 6–12.');
  const s4 = await mkShift(opps[1], 10, 10, 12, 4, ['Teaching', 'Mentoring']);
  const s5 = await mkShift(opps[2], 4, 9, 13, 8, ['Cooking'], 'Aprons provided. Vegetarian menu.');
  const s6 = await mkShift(opps[2], 11, 9, 13, 8, ['Cooking', 'Organising']);
  const s7 = await mkShift(opps[3], 1, 16, 18, 3, ['Animal care'], 'First-timers paired with calm dogs.');
  const s8 = await mkShift(opps[3], 5, 16, 18, 3, ['Animal care']);
  const s9 = await mkShift(opps[4], 2, 17, 19, 5, ['Counselling']);
  const s10 = await mkShift(opps[5], 6, 9, 14, 10, ['First aid', 'Organising'], 'Doctors confirmed. Registration desk opens 8:30.');
  // One deliberately full shift, to show the waitlist.
  const sFull = await mkShift(opps[3], 3, 16, 18, 2, ['Animal care'], 'Popular slot — waitlist is open.');

  await Signup.create([
    { shift: s1._id, volunteer: arjun._id, status: 'confirmed' },
    { shift: s1._id, volunteer: priya._id, status: 'confirmed' },
    { shift: s3._id, volunteer: sana._id, status: 'confirmed' },
    { shift: s5._id, volunteer: sana._id, status: 'confirmed' },
    { shift: s5._id, volunteer: rohan._id, status: 'confirmed' },
    { shift: s7._id, volunteer: priya._id, status: 'confirmed' },
    { shift: s9._id, volunteer: kabir._id, status: 'confirmed' },
    { shift: s10._id, volunteer: arjun._id, status: 'confirmed' },
    { shift: s10._id, volunteer: kabir._id, status: 'confirmed' },
    // Full shift: two confirmed, one waitlisted.
    { shift: sFull._id, volunteer: priya._id, status: 'confirmed' },
    { shift: sFull._id, volunteer: arjun._id, status: 'confirmed' },
    { shift: sFull._id, volunteer: kabir._id, status: 'waitlisted', waitlistPosition: 1 }
  ]);

  // Completed shifts with verified hours, so the impact pages have real data.
  const done = async (opp, days, sh, eh, attendees) => {
    const shift = await Shift.create({
      opportunity: opp._id, startsAt: at(days, sh), endsAt: at(days, eh),
      capacity: 6, requiredSkills: [], status: 'completed'
    });
    const hours = (at(days, eh) - at(days, sh)) / hour;
    for (const v of attendees) {
      await Signup.create({ shift: shift._id, volunteer: v._id, status: 'attended' });
      await HoursEntry.create({
        volunteer: v._id, shift: shift._id, opportunity: opp._id,
        hours, verifiedBy: meera._id, note: 'Verified attendance'
      });
    }
    return shift;
  };
  const d1 = await done(opps[0], -3, 8, 11, [arjun, priya]);
  const d2 = await done(opps[2], -6, 9, 13, [sana, rohan]);
  const d3 = await done(opps[1], -9, 10, 12, [sana, arjun]);
  // One completed shift with a no-show, so reliability is a real
  // computed value somewhere in the sample data (Rohan: 1 attended, 1 no-show).
  const d4 = await Shift.create({
    opportunity: opps[5]._id, startsAt: at(-12, 9), endsAt: at(-12, 14),
    capacity: 10, requiredSkills: [], status: 'completed'
  });
  await Signup.create({ shift: d4._id, volunteer: rohan._id, status: 'no-show' });

  await Review.create([
    { shift: d1._id, reviewer: arjun._id, reviewee: priya._id, rating: 5, comment: 'Knew every plant by name and kept the whole team going.' },
    { shift: d1._id, reviewer: priya._id, reviewee: arjun._id, rating: 5, comment: 'Carried the heavy tools without being asked. Solid teammate.' },
    { shift: d2._id, reviewer: sana._id, reviewee: rohan._id, rating: 4, comment: 'Set up the serving line fast and kept it running smoothly.' },
    { shift: d3._id, reviewer: sana._id, reviewee: arjun._id, rating: 5, comment: 'Great with the kids — patient, funny and always on time.' }
  ]);

  return true;
}

module.exports = seed;
