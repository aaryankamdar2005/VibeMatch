const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 10;
// Precomputed cost-10 dummy hash used when a login email does not exist to reduce timing differences
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-timing-guard-password', SALT_ROUNDS);

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/**
 * Build a plain public user object so passwordHash is never returned even if present in memory.
 */
function sanitizeUser(userDoc) {
  const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
}

async function register(req, res) {
  const { name, email, password, avatar } = req.body;

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    avatar: avatar || '',
  });

  const token = signToken(user._id);
  res.status(201).json({
    token,
    user: sanitizeUser(user),
  });
}

async function login(req, res) {
  const { email, password } = req.body;

  // passwordHash has select: false on the schema, so explicitly request it here
  const user = await User.findOne({ email }).select('+passwordHash');

  // Always run bcrypt.compare and return the same generic error to reduce email enumeration signals
  if (!user) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    throw new AppError(401, 'Invalid email or password');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = signToken(user._id);
  res.status(200).json({
    token,
    user: sanitizeUser(user),
  });
}

async function getMe(req, res) {
  res.status(200).json({
    user: sanitizeUser(req.user),
  });
}

module.exports = {
  register,
  login,
  getMe,
  sanitizeUser,
};
