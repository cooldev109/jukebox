import { Request, Response, NextFunction } from 'express';
import { venuesService } from './venues.service.js';
import { param } from '../../utils/params.js';

export class VenuesController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await venuesService.list(req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venuesService.get(
        param(req, 'id'),
        req.user?.userId,
        req.user?.role,
      );
      res.json({ data: venue });
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venuesService.create(req.body);
      res.status(201).json({ data: venue });
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venuesService.update(
        param(req, 'id'),
        req.body,
        req.user?.userId,
        req.user?.role,
      );
      res.json({ data: venue });
    } catch (err) { next(err); }
  }

  async listMachines(req: Request, res: Response, next: NextFunction) {
    try {
      const machines = await venuesService.listMachines(
        param(req, 'id'),
        req.user?.userId,
        req.user?.role,
      );
      res.json({ data: machines });
    } catch (err) { next(err); }
  }

  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await venuesService.getStats(
        param(req, 'id'),
        req.query as any,
        req.user?.userId,
        req.user?.role,
      );
      res.json(result);
    } catch (err) { next(err); }
  }

  async updatePricing(req: Request, res: Response, next: NextFunction) {
    try {
      const pricing = await venuesService.updatePricing(
        param(req, 'id'),
        req.body,
        req.user?.userId,
        req.user?.role,
      );
      res.json({ data: pricing });
    } catch (err) { next(err); }
  }

  async updateCommission(req: Request, res: Response, next: NextFunction) {
    try {
      const commission = await venuesService.updateCommission(
        param(req, 'id'),
        req.body,
      );
      res.json({ data: commission });
    } catch (err) { next(err); }
  }
}

export const venuesController = new VenuesController();
