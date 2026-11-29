import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { User } from '../users/user.model.js';
import { Session } from './session.model.js';
import { AppError } from '../../utils/errors.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/tokens.js';

function refreshCookieOptions() {
  const sameSite = env.COOKIE_SAME_SITE;
  return {
    httpOnly: true,
    secure: env.isProduction || env.COOKIE_SECURE === 'true',
    sameSite,
    path: '/api/v1/auth',
  };
}

export function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, {
    ...refreshCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie('refreshToken', refreshCookieOptions());
}

export async function login({ email, password, userAgent, ipAddress }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = user ? await user.comparePassword(password) : false;

  if (!valid || user.status !== 'active') {
    throw new AppError('Invalid email or password', 401);
  }

  const familyId = crypto.randomUUID();
  const session = await Session.create({
    user: user._id,
    familyId,
    refreshTokenHash: 'pending',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    userAgent,
    ipAddress,
  });

  const refreshToken = signRefreshToken({
    userId: String(user._id),
    sessionId: String(session._id),
    familyId,
  });
  session.refreshTokenHash = hashToken(refreshToken);
  await session.save();

  return {
    accessToken: signAccessToken(user),
    refreshToken,
    user: user.toJSON(),
  };
}

export async function refresh(refreshToken) {
  if (!refreshToken) throw new AppError('Authentication required', 401);

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Authentication required', 401);
  }

  const session = await Session.findById(payload.sid).select('+refreshTokenHash');
  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    if (session?.familyId) {
      await Session.updateMany(
        { familyId: session.familyId, revokedAt: null },
        { $set: { revokedAt: new Date(), revokedReason: 'reuse_detected' } },
      );
    }
    throw new AppError('Authentication required', 401);
  }

  if (session.refreshTokenHash !== hashToken(refreshToken)) {
    await Session.updateMany(
      { familyId: session.familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'reuse_detected' } },
    );
    throw new AppError('Authentication required', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active') {
    throw new AppError('Authentication required', 401);
  }

  const newRefreshToken = signRefreshToken({
    userId: String(user._id),
    sessionId: String(session._id),
    familyId: session.familyId,
  });
  session.refreshTokenHash = hashToken(newRefreshToken);
  await session.save();

  return {
    accessToken: signAccessToken(user),
    refreshToken: newRefreshToken,
  };
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  try {
    const payload = verifyRefreshToken(refreshToken);
    await Session.updateOne(
      { _id: payload.sid, familyId: payload.family, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'logout' } },
    );
  } catch {
    return;
  }
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email }).select(
    '+passwordResetTokenHash +passwordResetExpiresAt',
  );
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = hashToken(token);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
  }
  return true;
}

export async function resetPassword(token, password) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) throw new AppError('Reset token is invalid or expired', 400);

  await user.setPassword(password);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  await user.save();
  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'password_reset' } },
  );
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError('Authentication required', 401);
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect', 400);
  }
  await user.setPassword(newPassword);
  await user.save();
  await Session.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'password_changed' } },
  );
}
