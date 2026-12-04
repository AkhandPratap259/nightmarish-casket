const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Venue = require('./models/Venue');
const Gig = require('./models/Gig');
const Application = require('./models/Application');
const Follow = require('./models/Follow');

// Demo accounts — password for all is GigDeck123!
async function seed() {
  if (await User.countDocuments()) return false;
  const hash = await bcrypt.hash('GigDeck123!', 10);
  const day = 86400000;
  const now = Date.now();
  const at = (days, h, m = 0) => {
    const d = new Date(now + days * day);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const mins = (h, m = 0) => h * 60 + m;

  // Musicians.
  const arjun = await User.create({
    name: 'Arjun Mehta', email: 'demo@gigdeck.example', passwordHash: hash,
    role: 'musician', actName: 'Arjun & The Monsoon', city: 'Mumbai',
    bio: 'Indie rock four-piece — jangly guitars, monsoon-season songs, loud choruses.',
    genres: ['Indie Rock', 'Alternative'], expectedFee: 25000, typicalAudience: 220,
    ratingAvg: 4.6, ratingCount: 12
  });
  const kabir = await User.create({
    name: 'Kabir Bedi', email: 'kabir@gigdeck.example', passwordHash: hash,
    role: 'musician', actName: 'Kabir Acoustic', city: 'Pune',
    bio: 'Solo acoustic storyteller — fingerstyle guitar and songs in Hindi and English.',
    genres: ['Acoustic', 'Folk'], expectedFee: 12000, typicalAudience: 120,
    ratingAvg: 4.8, ratingCount: 9
  });
  const sana = await User.create({
    name: 'Sana Sheikh', email: 'sana@gigdeck.example', passwordHash: hash,
    role: 'musician', actName: 'Sana Soul', city: 'Delhi',
    bio: 'Soul and R&B vocalist with a three-piece band — slow burns and big finishes.',
    genres: ['Soul', 'R&B'], expectedFee: 18000, typicalAudience: 150,
    ratingAvg: 4.4, ratingCount: 7
  });
  const rohan = await User.create({
    name: 'Rohan Gupta', email: 'rohan@gigdeck.example', passwordHash: hash,
    role: 'musician', actName: 'Rohan & The Reverb', city: 'Bengaluru',
    bio: 'Blues trio — slide guitar, harmonica and a drummer who never rushes.',
    genres: ['Blues', 'Rock'], expectedFee: 15000, typicalAudience: 100,
    ratingAvg: 4.2, ratingCount: 5
  });
  const priya = await User.create({
    name: 'Priya Sharma', email: 'priya@gigdeck.example', passwordHash: hash,
    role: 'musician', actName: 'Priya Electronica', city: 'Mumbai',
    bio: 'Live electronic set — synths, drum machines and a light rig she builds herself.',
    genres: ['Electronic', 'Dance'], expectedFee: 30000, typicalAudience: 350,
    ratingAvg: 4.7, ratingCount: 15
  });
  const dev = await User.create({
    name: 'Dev Patel', email: 'dev@gigdeck.example', passwordHash: hash,
    role: 'musician', actName: 'Dev & The Dhol', city: 'Ahmedabad',
    bio: 'Fusion act mixing dhol, tabla and electric bass — built for dancing crowds.',
    genres: ['Fusion', 'World'], expectedFee: 20000, typicalAudience: 200,
    ratingAvg: 4.5, ratingCount: 8
  });

  // Venue account + admin + fan.
  const venueUser = await User.create({
    name: 'Meera Iyer', email: 'venue@gigdeck.example', passwordHash: hash,
    role: 'venue', city: 'Mumbai',
    bio: 'Books live music for four rooms across Mumbai, Bengaluru, Delhi and Pune.'
  });
  const fan = await User.create({
    name: 'Ishita Rao', email: 'fan@gigdeck.example', passwordHash: hash,
    role: 'fan', city: 'Bengaluru',
    bio: 'Goes to at least one live gig a week. Collects setlists.'
  });
  await User.create({
    name: 'GigDeck Admin', email: 'admin@gigdeck.example', passwordHash: hash,
    role: 'admin', city: 'Mumbai', bio: 'GigDeck administrator.'
  });

  const venues = await Venue.create([
    {
      name: 'The Blue Frog Annex', owner: venueUser._id, city: 'Mumbai',
      address: 'Mathuradas Mills Compound, Lower Parel', capacity: 400,
      stage: 'Main Stage', genres: ['Indie Rock', 'Electronic', 'Fusion'],
      description: 'A 400-capacity room with a proper PA and a crowd that actually listens.'
    },
    {
      name: 'Humming Tree Rooftop', owner: venueUser._id, city: 'Bengaluru',
      address: '12th Main, Indiranagar', capacity: 250,
      stage: 'Rooftop Stage', genres: ['Acoustic', 'Soul', 'Blues'],
      description: 'Open-air rooftop gigs under string lights. Sound curfew at 22:30.'
    },
    {
      name: 'The Piano Man Jazz Club', owner: venueUser._id, city: 'Delhi',
      address: 'B-6, Safdarjung Enclave', capacity: 180,
      stage: 'Jazz Room', genres: ['Soul', 'Blues', 'Jazz'],
      description: 'Intimate listening room — 180 seats, no talking during the set.'
    },
    {
      name: 'High Spirits Courtyard', owner: venueUser._id, city: 'Pune',
      address: 'Koregaon Park', capacity: 300,
      stage: 'Courtyard Stage', genres: ['Indie Rock', 'Fusion', 'Folk'],
      description: 'Courtyard stage with a big dance floor and a late licence.'
    }
  ]);
  const [frog, tree, piano, spirits] = venues;

  const gigs = await Gig.create([
    {
      title: 'Friday Indie Night', venue: frog._id, postedBy: venueUser._id,
      date: at(0, 19), startMin: mins(19), endMin: mins(22), genre: 'Indie Rock',
      feeOffered: 28000, capacity: 400, city: 'Mumbai', stage: 'Main Stage',
      description: 'Headline indie slot — three 45-minute sets and a late encore window.'
    },
    {
      title: 'Rooftop Acoustic Evening', venue: tree._id, postedBy: venueUser._id,
      date: at(0, 18, 30), startMin: mins(18, 30), endMin: mins(21), genre: 'Acoustic',
      feeOffered: 15000, capacity: 250, city: 'Bengaluru', stage: 'Rooftop Stage',
      description: 'Unplugged sets as the sun goes down. Two 40-minute sets.'
    },
    {
      title: 'Soul Sunday', venue: piano._id, postedBy: venueUser._id,
      date: at(2, 19), startMin: mins(19), endMin: mins(21, 30), genre: 'Soul',
      feeOffered: 20000, capacity: 180, city: 'Delhi', stage: 'Jazz Room',
      description: 'A seated soul night — warm vocals, keys and a quiet room.'
    },
    {
      title: 'Electronic Pulse', venue: frog._id, postedBy: venueUser._id,
      date: at(3, 21), startMin: mins(21), endMin: mins(23, 30), genre: 'Electronic',
      feeOffered: 35000, capacity: 400, city: 'Mumbai', stage: 'Main Stage',
      description: 'Late-night electronic set with a full light rig. 150 minutes of stage time.'
    },
    {
      title: 'Blues & Brews', venue: tree._id, postedBy: venueUser._id,
      date: at(4, 19, 30), startMin: mins(19, 30), endMin: mins(22), genre: 'Blues',
      feeOffered: 16000, capacity: 250, city: 'Bengaluru', stage: 'Rooftop Stage',
      description: 'Friday blues — two sets, harmonica welcome.'
    },
    {
      title: 'Fusion Fiesta', venue: spirits._id, postedBy: venueUser._id,
      date: at(5, 19), startMin: mins(19), endMin: mins(22, 30), genre: 'Fusion',
      feeOffered: 22000, capacity: 300, city: 'Pune', stage: 'Courtyard Stage',
      description: 'High-energy fusion night to close the week — big dance floor, big sound.'
    },
    {
      title: 'Folk Under the Stars', venue: spirits._id, postedBy: venueUser._id,
      date: at(6, 18), startMin: mins(18), endMin: mins(20, 30), genre: 'Folk',
      feeOffered: 14000, capacity: 300, city: 'Pune', stage: 'Courtyard Stage',
      description: 'Storytelling folk sets in the courtyard — families welcome.'
    },
    {
      title: 'Jazz After Dark', venue: piano._id, postedBy: venueUser._id,
      date: at(1, 20), startMin: mins(20), endMin: mins(22, 30), genre: 'Jazz',
      feeOffered: 18000, capacity: 180, city: 'Delhi', stage: 'Jazz Room',
      description: 'Late jazz set — standards and originals, two sets with a break.'
    },
    {
      title: 'Indie Showcase: New Acts', venue: tree._id, postedBy: venueUser._id,
      date: at(6, 19), startMin: mins(19), endMin: mins(21), genre: 'Indie Rock',
      feeOffered: 12000, capacity: 250, city: 'Bengaluru', stage: 'Rooftop Stage',
      description: 'A short showcase slot for newer indie acts — 60 minutes, one set.'
    },
    {
      title: 'R&B Slow Jam', venue: frog._id, postedBy: venueUser._id,
      date: at(2, 20, 30), startMin: mins(20, 30), endMin: mins(23), genre: 'R&B',
      feeOffered: 21000, capacity: 400, city: 'Mumbai', stage: 'Main Stage',
      description: 'Slow-jam R&B night — velvet vocals and a late finish.'
    }
  ]);
  const [g1, g2, g3, g4, g5, g6, g7, g8, g9, g10] = gigs;

  // Applications in mixed states. g1 is booked (Arjun accepted); its
  // other pending applications were auto-rejected at seed time to match
  // the rule that accepting rejects the rest.
  await Application.create([
    {
      gig: g1._id, musician: arjun._id, status: 'accepted',
      message: 'We would love to headline — our new single is built for a room this size.',
      setlist: [
        { title: 'Monsoon Radio', durationMin: 4 },
        { title: 'Lower Parel Nights', durationMin: 5 },
        { title: 'Paper Planes', durationMin: 4 },
        { title: 'Chai at Midnight', durationMin: 6 },
        { title: 'Full Circle', durationMin: 5 }
      ]
    },
    { gig: g1._id, musician: rohan._id, status: 'rejected', message: 'Blues trio available for the Friday slot.' },
    { gig: g2._id, musician: kabir._id, status: 'pending', message: 'Rooftop suits our unplugged set perfectly.' },
    { gig: g2._id, musician: sana._id, status: 'pending', message: 'Happy to do an acoustic soul set.' },
    { gig: g3._id, musician: sana._id, status: 'pending', message: 'Soul Sunday is exactly our room.' },
    { gig: g4._id, musician: priya._id, status: 'pending', message: 'Full light rig ready — 150 minutes, no filler.' },
    { gig: g5._id, musician: rohan._id, status: 'pending', message: 'Two blues sets, harmonica included.' },
    { gig: g6._id, musician: dev._id, status: 'pending', message: 'Dhol, tabla and bass — the courtyard will dance.' },
    { gig: g9._id, musician: kabir._id, status: 'pending', message: 'New material, tight 60-minute set.' }
  ]);
  await Gig.findByIdAndUpdate(g1._id, { status: 'booked', bookedMusician: arjun._id });

  // Follows: the demo fan follows two musicians and a venue; Arjun
  // follows the Blue Frog Annex.
  await Follow.create([
    { follower: fan._id, targetType: 'musician', targetId: arjun._id },
    { follower: fan._id, targetType: 'musician', targetId: priya._id },
    { follower: fan._id, targetType: 'venue', targetId: frog._id },
    { follower: arjun._id, targetType: 'venue', targetId: frog._id }
  ]);

  return true;
}

module.exports = seed;
