const { rateLimit } = require('express-rate-limit');
const env = require('../config/env');

// Limits how many requests one IP address can make in 15 minutes
const makeLimiter = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.nodeEnv === 'test',
    message: { success: false, message: 'Too many requests, try again later', data: null },
  });

module.exports = {
  apiLimiter: makeLimiter(200),
  authLimiter: makeLimiter(20), // stricter, to slow down password guessing
};
