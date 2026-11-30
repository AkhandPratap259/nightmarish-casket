// Seed: 12 public-domain classics with real authors and years, three
// demo accounts, and a small honest loan history for the demo member so
// the dashboard, timeline and seals have real data on first run.
const bcrypt = require('bcryptjs');
const { User, Book, Copy, Loan, Reservation } = require('./models/models');
const { addDays, evaluateSeals } = require('./lib/library');

const BOOKS = [
  { title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, genre: 'Classic', pages: 432, coverColor: '#C73E2C', motif: 'plum', description: 'Elizabeth Bennet navigates love, class and reputation in Regency England.' },
  { title: 'Moby-Dick', author: 'Herman Melville', year: 1851, genre: 'Classic', pages: 635, coverColor: '#2E4A6B', motif: 'waves', description: 'Captain Ahab chases the white whale across the oceans.' },
  { title: 'Jane Eyre', author: 'Charlotte Brontë', year: 1847, genre: 'Classic', pages: 507, coverColor: '#5B4A68', motif: 'mountain', description: 'An orphaned governess finds independence and love at Thornfield Hall.' },
  { title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', year: 1892, genre: 'Mystery', pages: 307, coverColor: '#1A1A18', motif: 'moon', description: 'Twelve cases for the detective of 221B Baker Street.' },
  { title: 'Frankenstein', author: 'Mary Shelley', year: 1818, genre: 'Gothic', pages: 280, coverColor: '#3E5C43', motif: 'mountain', description: 'A scientist gives life to a creature and loses control of it.' },
  { title: 'Wuthering Heights', author: 'Emily Brontë', year: 1847, genre: 'Classic', pages: 342, coverColor: '#7A6A53', motif: 'fan', description: 'Heathcliff and Catherine, bound across the Yorkshire moors.' },
  { title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', year: 1890, genre: 'Gothic', pages: 254, coverColor: '#B98A2F', motif: 'crane', description: 'A portrait ages while its subject stays young.' },
  { title: 'Dracula', author: 'Bram Stoker', year: 1897, genre: 'Gothic', pages: 488, coverColor: '#6B1F1F', motif: 'moon', description: 'Count Dracula travels from Transylvania to England.' },
  { title: 'The Time Machine', author: 'H. G. Wells', year: 1895, genre: 'Science Fiction', pages: 118, coverColor: '#2E6B5E', motif: 'waves', description: 'A Victorian inventor journeys to the year 802,701.' },
  { title: 'The War of the Worlds', author: 'H. G. Wells', year: 1898, genre: 'Science Fiction', pages: 192, coverColor: '#C75B2C', motif: 'crane', description: 'Martians land in England and the invasion begins.' },
  { title: 'Around the World in Eighty Days', author: 'Jules Verne', year: 1873, genre: 'Adventure', pages: 240, coverColor: '#2E4A6B', motif: 'fan', description: 'Phileas Fogg bets he can circle the globe in eighty days.' },
  { title: 'The Scarlet Letter', author: 'Nathaniel Hawthorne', year: 1850, genre: 'Classic', pages: 238, coverColor: '#8C2F39', motif: 'plum', description: 'Hester Prynne bears a scarlet letter in Puritan Boston.' }
];

async function seed() {
  if (await Book.countDocuments()) return false;
  const hash = await bcrypt.hash('Shiori123!', 10);

  const librarian = await User.create({
    name: 'Demo Librarian', email: 'librarian@shiori.example',
    passwordHash: hash, role: 'librarian'
  });
  const member = await User.create({
    name: 'Demo Member', email: 'member@shiori.example',
    passwordHash: hash, role: 'member'
  });
  const reader = await User.create({
    name: 'Demo Reader', email: 'reader@shiori.example',
    passwordHash: hash, role: 'member'
  });

  const now = new Date();
  const booksByTitle = {};
  for (const b of BOOKS) {
    const book = await Book.create(b);
    booksByTitle[b.title] = book;
    // 2 copies of each title; The Time Machine gets 1 so its queue shows.
    const copies = b.title === 'The Time Machine' ? 1 : 2;
    for (let i = 1; i <= copies; i++) {
      await Copy.create({
        book: book._id,
        code: `SH-${String(Object.keys(booksByTitle).length).padStart(2, '0')}${i}`,
        status: 'available'
      });
    }
  }

  const copyOf = async (title, n = 0) => {
    const copies = await Copy.find({ book: booksByTitle[title]._id }).sort({ code: 1 });
    return copies[n];
  };

  // Demo member history: one active loan, two on-time returns.
  const pride = await copyOf('Pride and Prejudice');
  pride.status = 'on-loan';
  await pride.save();
  await Loan.create({
    member: member._id, copy: pride._id,
    book: booksByTitle['Pride and Prejudice']._id,
    borrowedAt: addDays(now, -10), dueAt: addDays(now, 4)
  });

  const dorian = await copyOf('The Picture of Dorian Gray');
  await Loan.create({
    member: member._id, copy: dorian._id,
    book: booksByTitle['The Picture of Dorian Gray']._id,
    borrowedAt: addDays(now, -25), dueAt: addDays(now, -11),
    returnedAt: addDays(now, -12)
  });

  const sherlock = await copyOf('The Adventures of Sherlock Holmes');
  await Loan.create({
    member: member._id, copy: sherlock._id,
    book: booksByTitle['The Adventures of Sherlock Holmes']._id,
    borrowedAt: addDays(now, -40), dueAt: addDays(now, -26),
    returnedAt: addDays(now, -27)
  });

  // The Time Machine is out on loan to the demo reader; the demo member
  // waits in the queue — this makes the forecast and queue visible.
  const timeMachine = await copyOf('The Time Machine');
  timeMachine.status = 'on-loan';
  await timeMachine.save();
  await Loan.create({
    member: reader._id, copy: timeMachine._id,
    book: booksByTitle['The Time Machine']._id,
    borrowedAt: addDays(now, -5), dueAt: addDays(now, 9)
  });
  await Reservation.create({
    member: member._id, book: booksByTitle['The Time Machine']._id, status: 'queued'
  });

  // Award seals the seeded history has genuinely earned.
  await evaluateSeals(member._id);
  await evaluateSeals(reader._id);
  return true;
}

module.exports = seed;
if (require.main === module) {
  const mongoose = require('mongoose');
  require('dotenv').config();
  const { MongoMemoryServer } = require('mongodb-memory-server');
  (async () => {
    const mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
    await mongoose.connect(mongod.getUri());
    const done = await seed();
    console.log(done ? 'Seeded' : 'Already seeded');
    process.exit(0);
  })();
}
