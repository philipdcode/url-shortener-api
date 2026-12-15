const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

// Only these fields are ever sent to the client (never the password)
const toPublicUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const createToken = (user) =>
  jwt.sign({ id: String(user._id) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

async function register({ name, email, password }) {
  if (await User.exists({ email })) throw new AppError(409, 'Email is already registered');

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hash });
  return { user: toPublicUser(user), token: createToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const matches = user && (await bcrypt.compare(password, user.password));
  // Same message for both cases, so attackers cannot find out which emails exist
  if (!matches) throw new AppError(401, 'Invalid email or password');

  return { user: toPublicUser(user), token: createToken(user) };
}

module.exports = { register, login, toPublicUser };
