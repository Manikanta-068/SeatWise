const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer = null;

/**
 * Connect to MongoDB using MONGODB_URI if provided, otherwise fall back
 * to an in-memory MongoDB instance for zero-config local execution.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
      console.log('Connected to MongoDB:', uri.replace(/\/\/.*@/, '//<credentials>@'));
      return;
    } catch (err) {
      console.warn(`Could not connect to MONGODB_URI (${err.message}); falling back to in-memory MongoDB.`);
    }
  }

  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log('Connected to in-memory MongoDB instance');
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
