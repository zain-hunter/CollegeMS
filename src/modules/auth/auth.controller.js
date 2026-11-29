import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } from './auth.validators.js';
import * as authService from './auth.service.js';

function parse(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(
      'Validation failed',
      422,
      result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    );
  }
  return result.data;
}

export async function csrfToken(req, res) {
  const token = randomUUID();
  res.cookie('csrfToken', token, {
    httpOnly: false,
    secure: env.isProduction || env.COOKIE_SECURE === 'true',
    sameSite: env.COOKIE_SAME_SITE,
  });
  res.json({ success: true, message: 'CSRF token created', data: { csrfToken: token } });
}

export async function login(req, res) {
  const input = parse(loginSchema, req.body);
  const result = await authService.login({
    ...input,
    userAgent: req.headers['user-agent']?.slice(0, 500),
    ipAddress: req.ip,
  });
  authService.setRefreshCookie(res, result.refreshToken);
  res.json({
    success: true,
    message: 'Login successful',
    data: { accessToken: result.accessToken, user: result.user },
  });
}

export async function logout(req, res) {
  await authService.logout(req.cookies?.refreshToken);
  authService.clearRefreshCookie(res);
  res.json({ success: true, message: 'Logout successful', data: {} });
}

export async function me(req, res) {
  res.json({ success: true, message: 'Request successful', data: { user: req.user } });
}

export async function refresh(req, res) {
  const result = await authService.refresh(req.cookies?.refreshToken);
  authService.setRefreshCookie(res, result.refreshToken);
  res.json({
    success: true,
    message: 'Token refreshed',
    data: { accessToken: result.accessToken },
  });
}

export async function forgotPassword(req, res) {
  const input = parse(forgotPasswordSchema, req.body);
  await authService.forgotPassword(input.email);
  res.json({
    success: true,
    message: 'If the account exists, password reset instructions have been sent',
    data: {},
  });
}

export async function resetPassword(req, res) {
  const input = parse(resetPasswordSchema, req.body);
  await authService.resetPassword(input.token, input.password);
  res.json({ success: true, message: 'Password reset successful', data: {} });
}

export async function changePassword(req, res) {
  const input = parse(changePasswordSchema, req.body);
  await authService.changePassword(req.user._id, input.currentPassword, input.newPassword);
  res.json({
    success: true,
    message: 'Password changed successfully',
    data: {},
  });
}
