require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { connectDB } = require('./db');

const app = express();
const CLIENT_ORIGINS = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const corsOptions = {
  origin: (origin, cb) => cb(null, !origin || CLIENT_ORIGINS.includes(origin)),
  credentials: true,
};
app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'astrolog', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/objects', require('./routes/objects'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/logs', require('./routes/logs'));
app.use('/api/equipment', require('./routes/equipment'));
app.use('/api/sky', require('./routes/sky'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CLIENT_ORIGINS } });
app.set('io', io);
io.on('connection', (socket) => {
  socket.join('public-feed');
  socket.on('disconnect', () => {});
});

const PORT = process.env.PORT || 5000;
connectDB().then(async () => {
  // In-memory DB is fresh per process: auto-seed on first start so the demo works.
  const CelestialObject = require('./models/CelestialObject');
  if ((await CelestialObject.countDocuments()) === 0) {
    const { seed } = require('./seed');
    // seed() would reconnect; instead seed into the already-open connection:
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      // Reuse seed logic by temporarily skipping its connect: call with a flag via env is overkill;
      // the seed module's connectDB is idempotent for an existing mongoose connection, so just run it
      // and do not close the connection afterwards.
      await seed({ close: false });
    }
  }
  server.listen(PORT, () => console.log(`AstroLog API listening on port ${PORT}`));
}).catch((e) => { console.error('Failed to start:', e); process.exit(1); });
