import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { UserRole } from '@jukebox/shared';
import { validate } from '../../middleware/validate.js';
import { machinesController } from './machines.controller.js';
import { createMachineSchema, updateMachineSchema } from './machines.validation.js';

const router = Router();

router.get('/', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE), (req, res, next) => machinesController.list(req, res, next));
// Public endpoint for QR code landing page (no auth required)
router.get('/:id/info', (req, res, next) => machinesController.getPublicInfo(req, res, next));
router.get('/:id', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER), (req, res, next) => machinesController.get(req, res, next));
router.post('/', authenticate, authorize(UserRole.ADMIN), validate(createMachineSchema), (req, res, next) => machinesController.create(req, res, next));
router.patch('/:id', authenticate, authorize(UserRole.ADMIN), validate(updateMachineSchema), (req, res, next) => machinesController.update(req, res, next));
router.post('/:id/heartbeat', (req, res, next) => machinesController.heartbeat(req, res, next));
router.get('/:id/alerts', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER), (req, res, next) => machinesController.getAlerts(req, res, next));
router.patch('/alerts/:alertId/resolve', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE), (req, res, next) => machinesController.resolveAlert(req, res, next));

export default router;
export { machinesService } from './machines.service.js';
export { machinesController } from './machines.controller.js';
