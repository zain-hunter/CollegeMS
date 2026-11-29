import { Router } from 'express';
import { authenticate, authorizeRoles, authorizePermissions } from '../../middleware/auth.js';
import { requireCsrf } from '../../middleware/csrf.js';
import * as controller from './user.controller.js';

export const userRoutes = Router();

userRoutes.use(authenticate);
userRoutes.get('/', authorizeRoles('admin', 'hr_officer', 'principal', 'vice_principal'), controller.list);
userRoutes.post('/', authorizeRoles('admin'), authorizePermissions('users:create'), requireCsrf, controller.create);
userRoutes.get('/:id', authorizeRoles('admin', 'hr_officer', 'principal', 'vice_principal'), controller.get);
userRoutes.patch('/:id', authorizeRoles('admin'), authorizePermissions('users:update'), requireCsrf, controller.update);
