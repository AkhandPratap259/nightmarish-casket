const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Offer = require('./models/Offer');
const HelpRequest = require('./models/HelpRequest');
const Exchange = require('./models/Exchange');
const LedgerEntry = require('./models/LedgerEntry');
const Review = require('./models/Review');

// Demo accounts — password for all is HourHive123!
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('HourHive123!', 10);
  const day = 86400000;
  const now = Date.now();

  const priya = await User.create({
    name: 'Priya Sharma', email: 'coordinator@hourhive.example', passwordHash: hash,
    role: 'coordinator', bio: 'Neighbourhood coordinator — I keep the hive humming.',
    neighbourhood: 'Civil Lines', skills: ['Gardening', 'Cooking'], credits: 3
  });
  const riya = await User.create({
    name: 'Riya Patel', email: 'demo@hourhive.example', passwordHash: hash,
    role: 'member', bio: 'Night-shift nurse, weekend cook, always short on time.',
    neighbourhood: 'Civil Lines', skills: ['Writing', 'Cooking'],
    credits: 3, creditsReserved: 2
  });
  const arjun = await User.create({
    name: 'Arjun Verma', email: 'arjun@hourhive.example', passwordHash: hash,
    role: 'member', bio: 'Retired teacher with a big veggie patch and a bigger appetite for cooking.',
    neighbourhood: 'Civil Lines', skills: ['Gardening', 'Cooking'], credits: 8
  });
  const sana = await User.create({
    name: 'Sana Sheikh', email: 'sana@hourhive.example', passwordHash: hash,
    role: 'member', bio: 'Language tutor — Hindi, Urdu and patient English practice.',
    neighbourhood: 'Sadar', skills: ['Language', 'Tutoring'], credits: 6
  });
  const rohan = await User.create({
    name: 'Rohan Gupta', email: 'rohan@hourhive.example', passwordHash: hash,
    role: 'member', bio: 'Fixes laptops, Wi-Fi and anything with a blinking light.',
    neighbourhood: 'Sadar', skills: ['Coding', 'Repairs'],
    credits: 4.5, ratingAvg: 5, ratingCount: 1
  });
  const meera = await User.create({
    name: 'Meera Nair', email: 'meera@hourhive.example', passwordHash: hash,
    role: 'member', bio: 'Guitar teacher and paper-craft hobbyist.',
    neighbourhood: 'Old City', skills: ['Music', 'Crafts'], credits: 6.5
  });
  await User.create({
    name: 'Hive Admin', email: 'admin@hourhive.example', passwordHash: hash,
    role: 'admin', bio: 'HourHive administrator.', neighbourhood: 'Civil Lines', credits: 3
  });

  const ledger = async (user, type, hours, balanceAfter, note, exchange = null) => {
    await LedgerEntry.create({ user: user._id, type, hours, balanceAfter, note, exchange });
  };
  for (const u of [priya, riya, arjun, sana, rohan, meera]) {
    await ledger(u, 'welcome', 3, 3, 'Welcome credits — every new member starts with 3 hours');
  }
  await ledger(riya, 'earn', 2, 5, 'Earned 2h for helping a neighbour with CV writing');
  await ledger(arjun, 'earn', 5, 8, 'Earned 5h for garden help and a cooking session');
  await ledger(sana, 'earn', 3, 6, 'Earned 3h for language practice sessions');
  // Rohan's and Meera's earn/spend entries are written with the completed
  // exchange below so they link to it — not here, to avoid duplicates.

  const offers = await Offer.create([
    {
      provider: arjun._id, title: 'Weekend veggie garden setup', category: 'Gardening',
      description: 'I will help you plan beds, sow seasonal vegetables and set up a simple watering routine. Bring gloves; I bring the seeds and the know-how.',
      hoursAvailable: 6, locationType: 'in-person', neighbourhood: 'Civil Lines',
      tags: ['vegetables', 'sowing', 'watering'], createdAt: new Date(now - 2 * day)
    },
    {
      provider: sana._id, title: 'Conversational Hindi & Urdu practice', category: 'Language',
      description: 'One-hour chat sessions over a call — everyday phrases, gentle corrections, and stories in Hindi or Urdu. All levels welcome.',
      hoursAvailable: 4, locationType: 'remote', neighbourhood: 'Sadar',
      tags: ['hindi', 'urdu', 'conversation'], createdAt: new Date(now - 1 * day)
    },
    {
      provider: rohan._id, title: 'Laptop & Wi-Fi troubleshooting', category: 'Repairs',
      description: 'Slow laptop, dead Wi-Fi, printer refusing to print — I diagnose it at your place or over a call and explain what I fixed.',
      hoursAvailable: 3.5, locationType: 'either', neighbourhood: 'Sadar',
      tags: ['laptop', 'wifi', 'printer'], createdAt: new Date(now - 3 * day)
    },
    {
      provider: meera._id, title: 'Beginner guitar — four chords in a week', category: 'Music',
      description: 'Four one-hour sessions and you will strum your first song. I bring a spare guitar if you do not have one yet.',
      hoursAvailable: 3, locationType: 'remote', neighbourhood: 'Old City',
      tags: ['guitar', 'beginner', 'chords'], createdAt: new Date(now - 1 * day)
    },
    {
      provider: arjun._id, title: 'Batch cooking: 5 tiffins for the week', category: 'Cooking',
      description: 'Sunday afternoon in your kitchen — five balanced tiffins, packed and labelled for the working week.',
      hoursAvailable: 4, locationType: 'in-person', neighbourhood: 'Civil Lines',
      tags: ['tiffin', 'meal prep', 'vegetarian'], createdAt: new Date(now - 4 * day)
    },
    {
      provider: sana._id, title: 'Class 10 maths, step by step', category: 'Tutoring',
      description: 'Algebra and geometry without the fear. I work from your school book and set two practice sets a week.',
      hoursAvailable: 6, locationType: 'remote', neighbourhood: 'Sadar',
      tags: ['maths', 'class 10', 'algebra'], createdAt: new Date(now - 5 * day)
    },
    {
      provider: rohan._id, title: 'Build a personal website in React', category: 'Coding',
      description: 'From a blank folder to a live personal site — components, routing and deployment, explained as we build it together.',
      hoursAvailable: 8, locationType: 'remote', neighbourhood: 'Sadar',
      tags: ['react', 'website', 'portfolio'], createdAt: new Date(now - 2 * day)
    },
    {
      provider: meera._id, title: 'Handmade paper flowers & gift wrap', category: 'Crafts',
      description: 'Paper flowers, gift wrapping and simple decorations for birthdays — made with you, not just for you.',
      hoursAvailable: 2, locationType: 'in-person', neighbourhood: 'Old City',
      tags: ['paper craft', 'gifts', 'decoration'], createdAt: new Date(now - 6 * day)
    }
  ]);

  const requests = await HelpRequest.create([
    {
      requester: riya._id, title: 'Help shifting furniture before the weekend', category: 'Errands',
      description: 'A bookshelf and a small almirah need to move two floors up. Two people, about two hours, Saturday morning.',
      hoursNeeded: 2, urgency: 'high', preferredTime: 'Saturday morning', locationType: 'in-person', neighbourhood: 'Civil Lines'
    },
    {
      requester: rohan._id, title: 'Someone to practise spoken English with', category: 'Language',
      description: 'I can read and write English fine, but I freeze while speaking. Looking for a patient partner, twice a week.',
      hoursNeeded: 3, urgency: 'normal', preferredTime: 'Evenings', locationType: 'remote', neighbourhood: 'Sadar'
    },
    {
      requester: meera._id, title: 'Prune the mango tree before monsoon', category: 'Gardening',
      description: 'One overgrown mango tree, a ladder, and someone who knows which branches to cut. I provide the ladder and the chai.',
      hoursNeeded: 2, urgency: 'normal', preferredTime: 'This week', locationType: 'in-person', neighbourhood: 'Old City'
    },
    {
      requester: arjun._id, title: 'Teach my daughter her first guitar chords', category: 'Music',
      description: 'My 9-year-old wants to play for her birthday next month. Four short sessions would make her day.',
      hoursNeeded: 2, urgency: 'normal', preferredTime: 'Weekday afternoons', locationType: 'remote', neighbourhood: 'Civil Lines'
    },
    {
      requester: sana._id, title: 'Fix the leaking kitchen tap', category: 'Repairs',
      description: 'The kitchen tap drips all night. It needs a washer change and maybe a new tap head — parts I will buy.',
      hoursNeeded: 1.5, urgency: 'high', preferredTime: 'Tomorrow', locationType: 'in-person', neighbourhood: 'Sadar'
    },
    {
      requester: riya._id, title: 'Weekly meal prep for a busy nurse', category: 'Cooking',
      description: 'Night shifts leave no time to cook. Looking for someone to prep five simple dinners a week, vegetarian.',
      hoursNeeded: 4, urgency: 'normal', preferredTime: 'Sundays', locationType: 'in-person', neighbourhood: 'Civil Lines'
    }
  ]);

  const ex1 = await Exchange.create({
    offer: offers[4]._id, provider: arjun._id, requester: riya._id, hours: 2,
    scheduledAt: new Date(now + 1 * day), notes: 'Vegetarian tiffins, no onion-garlic on Tuesdays.',
    status: 'confirmed'
  });
  await ledger(riya, 'hold', -2, 3, 'Held for batch-cooking exchange with Arjun', ex1._id);

  const ex2 = await Exchange.create({
    offer: offers[2]._id, provider: rohan._id, requester: meera._id, hours: 1.5,
    scheduledAt: new Date(now - 1 * day), notes: 'Wi-Fi kept dropping in the back room.',
    status: 'completed', completedAt: new Date(now - 1 * day)
  });
  await ledger(meera, 'earn', 5, 8, 'Earned 5h for guitar lessons and gift wrapping', ex2._id);
  await ledger(meera, 'spend', -1.5, 6.5, 'Paid 1.5h for laptop repair', ex2._id);
  await ledger(rohan, 'earn', 1.5, 4.5, 'Earned 1.5h for fixing a laptop', ex2._id);

  await Exchange.create({
    offer: offers[3]._id, provider: meera._id, requester: arjun._id, hours: 1,
    scheduledAt: new Date(now + 2 * day), notes: 'First session — absolute beginner.',
    status: 'proposed'
  });

  await Review.create({
    exchange: ex2._id, reviewer: meera._id, reviewee: rohan._id, rating: 5,
    comment: 'Fixed my Wi-Fi in twenty minutes and showed me why it kept dropping. Patient and clear.'
  });

  return true;
}

module.exports = seed;
