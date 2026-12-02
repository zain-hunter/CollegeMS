import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './auth.controller.js';

export const authRoutes = Router();

/**
 * @openapi
 * /auth/csrf:
 *   get:
 *     summary: Issue the CSRF token cookie and token value
 *     tags: [Auth]
 *     responses:
 *       200: { description: CSRF token returned in the response and cookie }
 * /auth/login:
 *   post:
 *     summary: Authenticate a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200: { description: Login successful }
 *       401: { description: Invalid credentials }
 *       422: { description: Validation error }
 * /auth/me:
 *   get:
 *     summary: Get the authenticated user
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Current user }
 *       401: { description: Authentication required }
 * /auth/refresh:
 *   post:
 *     summary: Rotate refresh token and return a new access token
 *     tags: [Auth]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Token refreshed }
 *       401: { description: Invalid or revoked refresh session }
 *       403: { description: Invalid CSRF token }
 * /auth/logout:
 *   post:
 *     summary: Revoke the current refresh session
 *     tags: [Auth]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Session revoked and refresh cookie cleared }
 *       403: { description: Invalid CSRF token }
 * /auth/forgot-password:
 *   post:
 *     summary: Request password reset instructions
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200: { description: Generic response whether or not the account exists }
 *       422: { description: Validation error }
 * /auth/reset-password:
 *   post:
 *     summary: Reset password with a valid reset token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, password]
 *             properties:
 *               token: { type: string }
 *               password: { type: string, format: password }
 *     responses:
 *       200: { description: Password reset }
 *       400: { description: Reset token invalid or expired }
 *       422: { description: Validation error }
 * /auth/change-password:
 *   patch:
 *     summary: Change the authenticated user's password
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: header
 *         name: X-CSRF-Token
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string, format: password }
 *               newPassword: { type: string, format: password }
 *     responses:
 *       200: { description: Password changed and sessions revoked }
 *       401: { description: Authentication required }
 *       403: { description: Invalid CSRF token }
 *       422: { description: Validation error }
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts',
    errors: [],
  },
});

authRoutes.get('/csrf', controller.csrfToken);
authRoutes.post('/login', loginLimiter, controller.login);
authRoutes.post('/logout', requireCsrf, controller.logout);
authRoutes.get('/me', authenticate, controller.me);
authRoutes.post('/refresh', requireCsrf, controller.refresh);
authRoutes.post('/forgot-password', controller.forgotPassword);
authRoutes.post('/reset-password', controller.resetPassword);
authRoutes.patch('/change-password', authenticate, requireCsrf, controller.changePassword);
