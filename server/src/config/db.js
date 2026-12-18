const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose.
 * Uses a short serverSelectionTimeoutMS so misconfigured credentials fail fast instead of hanging.
 */
async function connectDB(mongoUri) {
  if (!mongoUri || mongoUri.includes('<username>')) {
    throw new Error('Cannot connect to MongoDB: set a valid MONGO_URI in server/.env');
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });

  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
