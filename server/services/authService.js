const User = require('../models/User');
const Workspace = require('../models/Workspace');
const AppError = require('../utils/AppError');
const { getRedis } = require('../config/redis');
const env = require('../config/env');

const TOKEN_FAMILY_PREFIX = 'rt:';

async function createUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw AppError.conflict('An account with this email already exists');

  const user = await User.create({ name, email, password });

  const defaultWorkspace = await Workspace.create({
    name: `${name}'s Workspace`,
    owner: user._id,
    members: [{ user: user._id, role: 'owner' }],
  });

  user.workspaces.push(defaultWorkspace._id);
  await user.save();

  return { user, workspace: defaultWorkspace };
}

function generateTokenPair(user) {
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();
  return { accessToken, refreshToken };
}

async function storeRefreshToken(user, refreshToken, userAgent = '') {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  user.cleanExpiredTokens();
  user.refreshTokens.push({ token: refreshToken, expiresAt, userAgent });

  if (user.refreshTokens.length > 5) {
    user.refreshTokens = user.refreshTokens.slice(-5);
  }
  await user.save();

  try {
    const redis = getRedis();
    await redis.setex(`${TOKEN_FAMILY_PREFIX}${refreshToken}`, 7 * 24 * 3600, user._id.toString());
  } catch (_) {}
}

async function verifyRefreshToken(token) {
  const jwt = require('jsonwebtoken');
  const decoded = jwt.verify(token, env.jwt.refreshSecret);

  const user = await User.findById(decoded.id).select('+password');
  if (!user) throw AppError.unauthorized('User not found');

  const stored = user.refreshTokens.find((rt) => rt.token === token);
  if (!stored || stored.expiresAt < new Date()) {
    user.refreshTokens = [];
    await user.save();
    throw AppError.unauthorized('Invalid refresh token – possible token reuse detected');
  }

  user.refreshTokens = user.refreshTokens.filter((rt) => rt.token !== token);
  await user.save();

  return user;
}

async function invalidateRefreshToken(userId, token) {
  const user = await User.findById(userId);
  if (user) {
    user.refreshTokens = user.refreshTokens.filter((rt) => rt.token !== token);
    await user.save();
  }

  try {
    const redis = getRedis();
    await redis.del(`${TOKEN_FAMILY_PREFIX}${token}`);
  } catch (_) {}
}

async function invalidateAllSessions(userId) {
  const user = await User.findById(userId);
  if (user) {
    user.refreshTokens = [];
    await user.save();
  }
}

module.exports = {
  createUser,
  generateTokenPair,
  storeRefreshToken,
  verifyRefreshToken,
  invalidateRefreshToken,
  invalidateAllSessions,
};
