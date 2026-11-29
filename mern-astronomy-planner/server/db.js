const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod = null;

async function connectDB() {
  if (require('mongoose').connection.readyState === 1) return;
  const uri = process.env.MONGO_URI;
  if (uri) {
    await mongoose.connect(uri);
    console.log('MongoDB connected (MONGO_URI)');
    return;
  }
  // In-memory fallback, independent of .env: force the x64 binary on Windows ARM
  // and give the instance 60 seconds to start (default is only 10s).
  const isWindowsArm = process.platform === 'win32' && process.arch === 'arm64';
  mongod = await MongoMemoryServer.create({
    binary: isWindowsArm ? { arch: 'x64' } : {},
    instance: { launchTimeout: 60000 }
  });
  const memUri = mongod.getUri();
  await mongoose.connect(memUri);
  console.log('MongoMemoryServer started (in-memory fallback)');
}

async function closeDB() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

module.exports = { connectDB, closeDB };
