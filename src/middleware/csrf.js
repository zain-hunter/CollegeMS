import { AppError } from '../utils/errors.js';

export function requireCsrf(req, res, next) {
  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    next(new AppError('Invalid CSRF token', 403));
    return;
  }
  next();
}
