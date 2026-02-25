import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { UserRole } from '@jukebox/shared';
import { queueController } from './queue.controller.js';
import { addToQueueSchema } from './queue.validation.js';
import { paymentController } from '../payments/payments.controller.js';

const router = Router();

// Get queue for a machine
router.get('/:machineId', authenticate, (req, res, next) => queueController.getQueue(req, res, next));

// Add song to queue (with payment)
router.post(
  '/add',
  authenticate,
  authorize(UserRole.CUSTOMER),
  validate(addToQueueSchema),
  (req, res, next) => paymentController.purchaseSong(req, res, next)
);

// Skip-queue a song (premium payment)
router.post(
  '/skip',
  authenticate,
  authorize(UserRole.CUSTOMER),
  validate(addToQueueSchema),
  (req, res, next) => paymentController.skipQueue(req, res, next)
);

// Remove item from queue
router.delete(
  '/:itemId',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.BAR_OWNER),
  (req, res, next) => queueController.removeItem(req, res, next)
);

// Clear entire queue
router.post(
  '/:machineId/clear',
  authenticate,
  authorize(UserRole.ADMIN, UserRole.BAR_OWNER),
  (req, res, next) => queueController.clearQueue(req, res, next)
);

export default router;
