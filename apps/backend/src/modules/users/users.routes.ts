import { Router } from 'express';
import { UserRole } from '@jukebox/shared';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { usersController } from './users.controller.js';
import { createStaffSchema, updateUserSchema } from './users.validation.js';

const router = Router();

router.get('/', authenticate, authorize(UserRole.ADMIN), (req, res, next) => usersController.list(req, res, next));
router.get('/:id', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE), (req, res, next) => usersController.get(req, res, next));
router.patch('/:id', authenticate, authorize(UserRole.ADMIN), validate(updateUserSchema), (req, res, next) => usersController.update(req, res, next));
router.delete('/:id', authenticate, authorize(UserRole.ADMIN), (req, res, next) => usersController.deactivate(req, res, next));
router.post('/create-staff', authenticate, authorize(UserRole.ADMIN), validate(createStaffSchema), (req, res, next) => usersController.createStaff(req, res, next));

export default router;
