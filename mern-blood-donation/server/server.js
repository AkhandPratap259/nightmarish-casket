require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { seed } = require('./seed');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'lifedrop', time: new Date().toISOString() }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/donors', require('./routes/donors'));
app.use('/api/analytics', require('./routes/analytics'));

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
  if (seeded) console.log('Seeded sample data (demo accounts + sample donors, requests, units, camps)');
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'] } });
  app.set('io', io);
  io.on('connection', (socket) => {
    socket.on('disconnect', () => {});
  });
  server.listen(PORT, () => console.log(`LifeDrop API running on http://localhost:${PORT}`));
}

start().catch((e) => { console.error('Failed to start server:', e); process.exit(1); });
