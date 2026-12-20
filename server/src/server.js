const app = require('./app');
const { env, validateServerEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

async function startServer() {
  validateServerEnv();
  const conn = await connectDB(env.MONGO_URI);
  console.log(`MongoDB connected: ${conn.connection.host}`);

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Closing server...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
