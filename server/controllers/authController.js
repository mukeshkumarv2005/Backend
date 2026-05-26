const User = require('../models/User');
const authService = require('../services/authService');
const { uploadToCloudinary, isConfigured } = require('../config/cloudinary');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const { user, workspace } = await authService.createUser({ name, email, password });
  const { accessToken, refreshToken } = authService.generateTokenPair(user);
  await authService.storeRefreshToken(user, refreshToken, req.headers['user-agent']);

  setTokenCookies(res, accessToken, refreshToken);

  res.status(201).json({
    success: true,
    data: {
      user,
      workspace,
      accessToken,
    },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw AppError.unauthorized('Invalid email or password');
  }

  user.status = 'online';
  user.lastSeen = new Date();
  await user.save();

  const { accessToken, refreshToken } = authService.generateTokenPair(user);
  await authService.storeRefreshToken(user, refreshToken, req.headers['user-agent']);

  setTokenCookies(res, accessToken, refreshToken);

  res.json({
    success: true,
    data: {
      user,
      accessToken,
    },
  });
});

exports.logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

  if (req.user) {
    req.user.status = 'offline';
    req.user.lastSeen = new Date();
    await req.user.save();

    if (refreshToken) {
      await authService.invalidateRefreshToken(req.user._id, refreshToken);
    }
  }

  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  res.json({ success: true, message: 'Logged out successfully' });
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;
  if (!token) throw AppError.unauthorized('Refresh token required');

  const user = await authService.verifyRefreshToken(token);
  const { accessToken, refreshToken } = authService.generateTokenPair(user);
  await authService.storeRefreshToken(user, refreshToken, req.headers['user-agent']);

  setTokenCookies(res, accessToken, refreshToken);

  res.json({
    success: true,
    data: { accessToken },
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('workspaces', 'name avatar');

  res.json({
    success: true,
    data: { user },
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'preferences'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({ success: true, data: { user } });
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw AppError.badRequest('No file uploaded');

  let avatarData;

  if (isConfigured) {
    const result = await uploadToCloudinary(req.file.path, { isAvatar: true });
    avatarData = { url: result.secure_url, publicId: result.public_id };
  } else {
    avatarData = { url: `/uploads/${req.file.filename}`, publicId: null };
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: avatarData },
    { new: true }
  );

  res.json({ success: true, data: { user } });
});

function setTokenCookies(res, accessToken, refreshToken) {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  };

  res.cookie('accessToken', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
  res.cookie('refreshToken', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
}
