import { Request, Response, NextFunction } from 'express';
import { affiliatesService } from './affiliates.service.js';
import { param } from '../../utils/params.js';
import { env } from '../../config/env.js';

export class AffiliatesController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await affiliatesService.list(
        req.query as any,
        req.user!.role,
        req.user!.userId
      );
      res.json(result);
    } catch (err) { next(err); }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.get(param(req, 'id'));
      res.json({ data: affiliate });
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.create(req.body);
      res.status(201).json({ data: affiliate });
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.update(param(req, 'id'), req.body);
      res.json({ data: affiliate });
    } catch (err) { next(err); }
  }

  async getEarnings(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await affiliatesService.getEarnings(param(req, 'id'), req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await affiliatesService.getStats(param(req, 'id'));
      res.json({ data: stats });
    } catch (err) { next(err); }
  }

  async getMyProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.getMyAffiliate(req.user!.userId);
      res.json({ data: affiliate });
    } catch (err) { next(err); }
  }

  async getMyEarnings(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.getMyAffiliate(req.user!.userId);
      const result = await affiliatesService.getEarnings(affiliate.id, req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async getMyStats(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.getMyAffiliate(req.user!.userId);
      const stats = await affiliatesService.getStats(affiliate.id);
      res.json({ data: stats });
    } catch (err) { next(err); }
  }

  async getMyQrCode(req: Request, res: Response, next: NextFunction) {
    try {
      const affiliate = await affiliatesService.getMyAffiliate(req.user!.userId);
      // Return QR code data (the frontend will render it)
      const appUrl = env.APP_URL || 'http://localhost:5173';
      const referralUrl = `${appUrl}/j/MACHINE_ID?ref=${affiliate.qrCode}`;
      res.json({
        data: {
          qrCode: affiliate.qrCode,
          referralUrl,
        },
      });
    } catch (err) { next(err); }
  }
}

export const affiliatesController = new AffiliatesController();
