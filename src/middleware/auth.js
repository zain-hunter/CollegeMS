import { User } from '../modules/users/user.model.js';
import { AppError } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub).lean();

    if (!user || user.status !== 'active') {
      throw new AppError('Authentication required', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      next(new AppError('Authentication required', 401));
      return;
    }
    next(error);
  }
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      next(new AppError('You do not have permission to perform this action', 403));
      return;
    }
    next();
  };
}

export function authorizePermissions(...permissions) {
  return (req, res, next) => {
    const allowed =
      req.user.role === 'admin' ||
      permissions.every((permission) => req.user.permissions?.includes(permission));

    if (!allowed) {
      next(new AppError('You do not have permission to perform this action', 403));
      return;
    }
    next();
  };
}
