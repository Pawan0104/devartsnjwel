import { MongoMemoryServer } from 'mongodb-memory-server';

// Starts an ephemeral MongoDB, seeds a demo catalogue and boots the API.
// Useful for local demos when Docker or MongoDB Atlas is not available.
const mongod = await MongoMemoryServer.create();
process.env.MONGO_URI = mongod.getUri('aurelia-dev');
process.env.JWT_SECRET ||= 'memory-demo-access-secret';
process.env.JWT_REFRESH_SECRET ||= 'memory-demo-refresh-secret';
process.env.NODE_ENV = 'development';

const { seed } = await import('../seeds/seed.js');
await seed({ keepOpen: true });
await import('../server.js');

const shutdown = async () => {
  await mongod.stop();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
