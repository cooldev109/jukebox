import { Request, Response, NextFunction } from 'express';
import { usersService } from './users.service.js';
import { param } from '../../utils/params.js';

export class UsersController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await usersService.list(req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await usersService.get(param(req, 'id'));
      res.json({ data: user });
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await usersService.update(param(req, 'id'), req.body);
      res.json({ data: user });
    } catch (err) { next(err); }
  }

  async deactivate(req: Request, res: Response, next: NextFunction) {
    try {
      await usersService.deactivate(param(req, 'id'));
      res.status(204).send();
    } catch (err) { next(err); }
  }

  async createStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await usersService.createStaff(req.body);
      res.status(201).json({ data: user });
    } catch (err) { next(err); }
  }
}

export const usersController = new UsersController();
