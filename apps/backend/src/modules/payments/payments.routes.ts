import { Router, raw } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { paymentLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import { paymentController } from './payments.controller.js';
import { topupSchema } from './payments.validation.js';
import { UserRole } from '@jukebox/shared';

const router = Router();

// Wallet balance
router.get('/balance', authenticate, (req, res, next) => paymentController.getBalance(req, res, next));

// Transaction history
router.get('/transactions', authenticate, (req, res, next) => paymentController.getTransactions(req, res, next));

// Pix top-up
router.post(
  '/topup/pix',
  authenticate,
  authorize(UserRole.CUSTOMER),
  paymentLimiter,
  validate(topupSchema),
  (req, res, next) => paymentController.createPixTopup(req, res, next)
);

// Card top-up
router.post(
  '/topup/card',
  authenticate,
  authorize(UserRole.CUSTOMER),
  paymentLimiter,
  validate(topupSchema),
  (req, res, next) => paymentController.createCardTopup(req, res, next)
);

// Stripe webhook - uses raw body for signature verification
router.post(
  '/webhooks/stripe',
  raw({ type: 'application/json' }),
  (req, res, next) => paymentController.stripeWebhook(req, res, next)
);

// Pix webhook
router.post('/webhooks/pix', (req, res, next) => paymentController.pixWebhook(req, res, next));

export default router;
