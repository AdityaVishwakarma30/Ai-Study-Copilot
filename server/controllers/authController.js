const crypto = require('crypto');
const { User } = require('../models');
const { signToken } = require('../utils/jwt');
const env = require('../config/env');
const { sendOtpEmail, sendPasswordResetEmail } = require('../services/email/emailService');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

function hashSecret(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function generateSixDigitOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

function timingSafeHexEqual(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, 'hex'), Buffer.from(hexB, 'hex'));
}

function sanitizeUser(user) {
  const words = (user.name || 'Student').trim().split(/\s+/);
  const avatarInitials = words
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    program: user.program,
    college: user.college,
    dailyStudyHours: user.dailyStudyHours,
    preferredMode: user.preferredMode,
    preferredLanguage: user.preferredLanguage,
    isEmailVerified: user.isEmailVerified !== false,
    avatarInitials,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, program, college } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  console.log('[REGISTER] Checking existing user:', normalizedEmail);
  const existing = await User.findOne({ email: normalizedEmail }).select(
    '+emailVerificationLastSentAt'
  );

  if (existing && existing.isEmailVerified !== false) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const otp = generateSixDigitOtp();
  const otpHash = hashSecret(otp);
  const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

  if (existing && existing.isEmailVerified === false) {
    if (
      existing.emailVerificationLastSentAt &&
      Date.now() - existing.emailVerificationLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      const waitSec = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (Date.now() - existing.emailVerificationLastSentAt.getTime())) / 1000
      );
      throw new ApiError(429, `Please wait ${waitSec}s before requesting another OTP.`);
    }

    existing.name = String(name).trim();
    existing.password = password;
    existing.program = program ? String(program).trim() : 'MCA Student';
    existing.college = college ? String(college).trim() : '';
    existing.emailVerificationOtpHash = otpHash;
    existing.emailVerificationOtpExpires = otpExpires;
    existing.emailVerificationAttempts = 0;
    existing.emailVerificationLastSentAt = new Date();
    await existing.save();

    await sendOtpEmail({ to: existing.email, name: existing.name, otp });

    console.log('[REGISTER] Sending 200 response to frontend');

    return res.status(200).json({
      success: true,
      requiresVerification: true,
      email: existing.email,
      message: 'A 6-digit verification OTP has been sent to your email.',
    });
  }

  console.log('[REGISTER] Creating new user...');

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    program: program ? String(program).trim() : 'MCA Student',
    college: college ? String(college).trim() : '',
    isEmailVerified: false,
    emailVerificationOtpHash: otpHash,
    emailVerificationOtpExpires: otpExpires,
    emailVerificationAttempts: 0,
    emailVerificationLastSentAt: new Date(),
  });

  console.log('[REGISTER] User created. Sending OTP email...');

  try {
    await sendOtpEmail({ to: user.email, name: user.name, otp });
  } catch (err) {
    await User.deleteOne({ _id: user._id }).catch(() => { });
    throw err;
  }

  console.log('[REGISTER] Sending 201 response to frontend');

  res.status(201).json({
    success: true,
    requiresVerification: true,
    email: user.email,
    message: 'Account created! Please verify your email using the 6-digit OTP sent to your inbox.',
  });
});

// POST /api/auth/verify-email
const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    throw new ApiError(400, 'Email and 6-digit OTP are required.');
  }

  const cleanOtp = String(otp).trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw new ApiError(400, 'Please enter a valid 6-digit numeric OTP.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    '+emailVerificationOtpHash +emailVerificationOtpExpires +emailVerificationAttempts'
  );

  if (!user) {
    throw new ApiError(404, 'No account found with this email.');
  }

  if (user.isEmailVerified === true) {
    return res.json({
      success: true,
      message: 'Your email is already verified. You can log in.',
    });
  }

  if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpires) {
    throw new ApiError(400, 'No active OTP found. Please request a new OTP.');
  }

  if (user.emailVerificationOtpExpires.getTime() < Date.now()) {
    user.emailVerificationOtpHash = undefined;
    user.emailVerificationOtpExpires = undefined;
    user.emailVerificationAttempts = 0;
    await user.save();
    throw new ApiError(400, 'OTP has expired. Please request a new OTP.');
  }

  if ((user.emailVerificationAttempts || 0) >= MAX_OTP_ATTEMPTS) {
    user.emailVerificationOtpHash = undefined;
    user.emailVerificationOtpExpires = undefined;
    user.emailVerificationAttempts = 0;
    await user.save();
    throw new ApiError(429, 'Too many incorrect OTP attempts. Please request a new OTP.');
  }

  const candidateHash = hashSecret(cleanOtp);
  if (!timingSafeHexEqual(candidateHash, user.emailVerificationOtpHash)) {
    user.emailVerificationAttempts = (user.emailVerificationAttempts || 0) + 1;
    const remaining = MAX_OTP_ATTEMPTS - user.emailVerificationAttempts;
    if (remaining <= 0) {
      user.emailVerificationOtpHash = undefined;
      user.emailVerificationOtpExpires = undefined;
      user.emailVerificationAttempts = 0;
      await user.save();
      throw new ApiError(429, 'Too many incorrect OTP attempts. Please request a new OTP.');
    }
    await user.save();
    throw new ApiError(400, `Incorrect OTP. ${remaining} attempt(s) remaining.`);
  }

  user.isEmailVerified = true;
  user.emailVerificationOtpHash = undefined;
  user.emailVerificationOtpExpires = undefined;
  user.emailVerificationAttempts = 0;
  user.emailVerificationLastSentAt = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email verified successfully! You can now log in.',
    user: sanitizeUser(user),
  });
});

// POST /api/auth/resend-otp
const resendOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Email is required.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+emailVerificationLastSentAt');

  if (!user) {
    throw new ApiError(404, 'No account found with this email.');
  }

  if (user.isEmailVerified !== false) {
    throw new ApiError(400, 'This email is already verified. Please log in.');
  }

  if (
    user.emailVerificationLastSentAt &&
    Date.now() - user.emailVerificationLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
  ) {
    const waitSec = Math.ceil(
      (OTP_RESEND_COOLDOWN_MS - (Date.now() - user.emailVerificationLastSentAt.getTime())) / 1000
    );
    throw new ApiError(429, `Please wait ${waitSec}s before requesting another OTP.`);
  }

  const otp = generateSixDigitOtp();
  user.emailVerificationOtpHash = hashSecret(otp);
  user.emailVerificationOtpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  user.emailVerificationAttempts = 0;
  user.emailVerificationLastSentAt = new Date();
  await user.save();

  await sendOtpEmail({ to: user.email, name: user.name, otp });

  res.json({
    success: true,
    cooldownSeconds: 60,
    message: 'A new 6-digit OTP has been sent to your email.',
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (user.isEmailVerified === false) {
    return res.status(403).json({
      success: false,
      requiresVerification: true,
      email: user.email,
      message: 'Please verify your email before logging in.',
    });
  }

  const token = signToken(user._id);

  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email || !String(email).trim()) {
    throw new ApiError(400, 'Please enter your email address.');
  }

  const genericMessage =
    'If an account with that email exists, a password reset link has been sent.';
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    return res.json({ success: true, message: genericMessage });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetTokenHash = hashSecret(rawToken);
  user.passwordResetExpires = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
  await user.save();

  const baseUrl = (env.clientUrl || 'http://localhost:5173').replace(/\/$/, '');
  const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

  try {
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
  } catch (err) {
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save().catch(() => { });
    throw err;
  }

  res.json({ success: true, message: genericMessage });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !String(token).trim()) {
    throw new ApiError(400, 'Invalid or missing password reset token.');
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Passwords do not match.');
  }

  const hashedToken = hashSecret(String(token).trim());
  const user = await User.findOne({
    passwordResetTokenHash: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  }).select('+password +passwordResetTokenHash +passwordResetExpires');

  if (!user) {
    throw new ApiError(400, 'Reset link is invalid or has expired. Please request a new one.');
  }

  user.password = password;
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password reset successful! You can now log in with your new password.',
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

// PATCH /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'name',
    'program',
    'college',
    'dailyStudyHours',
    'preferredMode',
    'preferredLanguage',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'No valid profile fields provided to update.');
  }

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    user: sanitizeUser(updatedUser),
  });
});

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
};
