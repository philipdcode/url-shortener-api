const app = require('./src/app');
const env = require('./src/config/env');
const connectDb = require('./src/config/db');

async function start() {
  env.checkEnv();
  await connectDb(env.mongoUri);
  app.listen(env.port, () => {
    console.log(`API running on ${env.baseUrl}`);
    console.log(`API docs at ${env.baseUrl}/api-docs`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
