import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { UserRole } from '@jukebox/shared';
import { validate } from '../../middleware/validate.js';
import { venuesController } from './venues.controller.js';
import {
  createVenueSchema,
  updateVenueSchema,
  updatePricingSchema,
  updateCommissionSchema,
} from './venues.validation.js';

const router = Router();

router.get('/', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE), (req, res, next) => venuesController.list(req, res, next));
router.get('/:id', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER), (req, res, next) => venuesController.get(req, res, next));
router.post('/', authenticate, authorize(UserRole.ADMIN), validate(createVenueSchema), (req, res, next) => venuesController.create(req, res, next));
router.patch('/:id', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER), validate(updateVenueSchema), (req, res, next) => venuesController.update(req, res, next));
router.get('/:id/machines', authenticate, authorize(UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER), (req, res, next) => venuesController.listMachines(req, res, next));
router.get('/:id/stats', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER), (req, res, next) => venuesController.getStats(req, res, next));
router.patch('/:id/pricing', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER), validate(updatePricingSchema), (req, res, next) => venuesController.updatePricing(req, res, next));
router.patch('/:id/commission', authenticate, authorize(UserRole.ADMIN), validate(updateCommissionSchema), (req, res, next) => venuesController.updateCommission(req, res, next));

export default router;
export { venuesService } from './venues.service.js';
export { venuesController } from './venues.controller.js';
