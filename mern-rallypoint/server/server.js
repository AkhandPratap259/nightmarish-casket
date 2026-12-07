require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const { MongoMemoryServer } = require('mongodb-memory-server');
const seed = require('./seed');
const app = express();
const PORT = process.env.PORT || 5000;
app.use(cors({ origin: [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true }));
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'rallypoint', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courts', require('./routes/courts'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/games', require('./routes/games'));
app.use('/api/teams', require('./routes/teams'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use((req, res) => res.status(404).json({ message: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => res.status(500).json({ message: err.message || 'Server error' }));
async function connectDb() {
  if (process.env.MONGO_URI) { await mongoose.connect(process.env.MONGO_URI); console.log('Connected to MongoDB (MONGO_URI)'); return null; }
  const isWindowsArm = process.platform === 'win32' && process.arch === 'arm64';
  const mongod = await MongoMemoryServer.create({ binary: isWindowsArm ? { arch: 'x64' } : {}, instance: { launchTimeout: 60000 } });
  await mongoose.connect(mongod.getUri());
  console.log('Connected to in-memory MongoDB (fallback)');
  return mongod;
}
async function start() {
  await connectDb();
  const seeded = await seed();
  if (seeded) console.log('Seeded demo data (10 users, 8 courts, 3 games, 2 bookings, 2 teams)');
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true } });
  app.set('io', io);
  io.on('connection', (socket) => { socket.on('join', () => socket.join('rallypoint')); });
  server.listen(PORT, () => console.log(`RallyPoint API listening on http://localhost:${PORT}`));
}
if (require.main === module) start();
module.exports = app;
