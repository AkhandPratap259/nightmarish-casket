require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { seed } = require('./seed');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'pawhaven', time: new Date().toISOString() }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/pets', require('./routes/pets'));
app.use('/api/match', require('./routes/match'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/foster', require('./routes/foster'));
app.use('/api/favourites', require('./routes/favourites'));
app.use('/api/shelters', require('./routes/shelters'));

app.use((req, res) => res.status(404).json({ message: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => res.status(500).json({ message: err.message || 'Server error' }));

async function connectDb() {
  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB (MONGO_URI)');
    return null;
  }
  // In-memory fallback. The x64 binary is forced in code (not just via
  // .env) because a missing or unloaded .env silently falls back to the
  // broken aarch64 download on Windows on ARM. launchTimeout is 60s
  // because the first-run x64 mongod under emulation routinely takes
  // longer than mongodb-memory-server's 10s default.
  const isWindowsArm = process.platform === 'win32' && process.arch === 'arm64';
  const mongod = await MongoMemoryServer.create({
    binary: isWindowsArm ? { arch: 'x64' } : {},
    instance: { launchTimeout: 60000 }
  });
  await mongoose.connect(mongod.getUri());
  console.log('Connected to in-memory MongoDB (fallback)');
  return mongod;
}

async function start() {
  await connectDb();
  const seeded = await seed();
  if (seeded) console.log('Seeded sample data (demo accounts + 2 shelters + 10 pets)');
  app.listen(PORT, () => console.log(`PawHaven API listening on http://localhost:${PORT}`));
}

if (require.main === module) start();

module.exports = app;
