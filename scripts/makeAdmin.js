// Usage: npm run make-admin -- someone@example.com
const mongoose = require('mongoose');
const env = require('../src/config/env');
const connectDb = require('../src/config/db');
const User = require('../src/models/User');

async function run() {
  const email = (process.argv[2] || '').toLowerCase();
  if (!email) throw new Error('Provide an email: npm run make-admin -- you@example.com');

  env.checkEnv();
  await connectDb(env.mongoUri);

  const user = await User.findOne({ email });
  if (!user) throw new Error('No user with that email. Register first.');

  user.role = 'admin';
  await user.save();
  console.log(`${email} is now an admin`);
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
