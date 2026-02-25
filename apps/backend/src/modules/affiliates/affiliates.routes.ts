import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { UserRole } from '@jukebox/shared';
import { affiliatesController } from './affiliates.controller.js';
import { createAffiliateSchema, updateAffiliateSchema } from './affiliates.validation.js';

const router = Router();

// Self-service routes for affiliates
router.get('/my', authenticate, authorize(UserRole.AFFILIATE), (req, res, next) => affiliatesController.getMyProfile(req, res, next));
router.get('/my/earnings', authenticate, authorize(UserRole.AFFILIATE), (req, res, next) => affiliatesController.getMyEarnings(req, res, next));
router.get('/my/stats', authenticate, authorize(UserRole.AFFILIATE), (req, res, next) => affiliatesController.getMyStats(req, res, next));
router.get('/my/qrcode', authenticate, authorize(UserRole.AFFILIATE), (req, res, next) => affiliatesController.getMyQrCode(req, res, next));

// Admin/owner management routes
router.get('/', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER), (req, res, next) => affiliatesController.list(req, res, next));
router.post('/', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER), validate(createAffiliateSchema), (req, res, next) => affiliatesController.create(req, res, next));
router.get('/:id', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER, UserRole.AFFILIATE), (req, res, next) => affiliatesController.get(req, res, next));
router.patch('/:id', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER), validate(updateAffiliateSchema), (req, res, next) => affiliatesController.update(req, res, next));
router.get('/:id/earnings', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER, UserRole.AFFILIATE), (req, res, next) => affiliatesController.getEarnings(req, res, next));
router.get('/:id/stats', authenticate, authorize(UserRole.ADMIN, UserRole.BAR_OWNER, UserRole.AFFILIATE), (req, res, next) => affiliatesController.getStats(req, res, next));

export default router;
