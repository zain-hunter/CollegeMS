import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './auth.controller.js';

export const authRoutes = Router();

/**
 * @openapi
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
 *     responses:
 *       200: { description: Token refreshed }
 *       401: { description: Invalid or revoked refresh session }
 *       403: { description: Invalid CSRF token }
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
