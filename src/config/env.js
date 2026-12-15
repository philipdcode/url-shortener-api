require('dotenv').config({ quiet: true });

const port = process.env.PORT || 5000;

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  // The public address of this API, used to build short links
  baseUrl: (
    (process.env.NODE_ENV === 'production' && process.env.RENDER_EXTERNAL_URL) ||
    process.env.BASE_URL ||
    `http://localhost:${port}`
  ).replace(/\/+$/, ''),
};

// Stop early with a clear message if a required setting is missing
env.checkEnv = () => {
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
};

module.exports = env;
