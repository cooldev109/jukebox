import { Request, Response, NextFunction } from 'express';
import { machinesService } from './machines.service.js';
import { AppError } from '../../utils/AppError.js';
import { param } from '../../utils/params.js';

export class MachinesController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await machinesService.list(req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const machine = await machinesService.get(param(req, 'id'));
      res.json({ data: machine });
    } catch (err) { next(err); }
  }

  async getPublicInfo(req: Request, res: Response, next: NextFunction) {
    try {
      const info = await machinesService.getPublicInfo(param(req, 'id'));
      res.json({ data: info });
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const machine = await machinesService.create(req.body);
      res.status(201).json({ data: machine });
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const machine = await machinesService.update(param(req, 'id'), req.body);
      res.json({ data: machine });
    } catch (err) { next(err); }
  }

  async heartbeat(req: Request, res: Response, next: NextFunction) {
    try {
      const machineId = param(req, 'id');
      const apiKey = req.headers['x-machine-key'] as string;

      if (!apiKey) {
        throw new AppError(401, 'Machine API key required');
      }

      const machine = await machinesService.get(machineId);

      if (machine.apiKey !== apiKey) {
        throw new AppError(401, 'Invalid machine API key');
      }

      const updated = await machinesService.heartbeat(machineId);
      res.json({ data: updated });
    } catch (err) { next(err); }
  }

  async getAlerts(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await machinesService.getAlerts(param(req, 'id'), req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async resolveAlert(req: Request, res: Response, next: NextFunction) {
    try {
      const alert = await machinesService.resolveAlert(param(req, 'alertId'));
      res.json({ data: alert });
    } catch (err) { next(err); }
  }
}

export const machinesController = new MachinesController();
