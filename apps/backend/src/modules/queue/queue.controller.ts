import { Request, Response, NextFunction } from 'express';
import { getQueueService } from '../../websocket/socket.js';
import { param } from '../../utils/params.js';

export class QueueController {
  async getQueue(req: Request, res: Response, next: NextFunction) {
    try {
      const machineId = param(req, 'machineId');
      const queueService = getQueueService();
      const queue = await queueService.getQueue(machineId);
      res.json({ data: queue });
    } catch (error) {
      next(error);
    }
  }

  async removeItem(req: Request, res: Response, next: NextFunction) {
    try {
      const itemId = param(req, 'itemId');
      const queueService = getQueueService();
      await queueService.removeFromQueue(itemId);
      res.json({ data: { message: 'Item removed from queue' } });
    } catch (error) {
      next(error);
    }
  }

  async clearQueue(req: Request, res: Response, next: NextFunction) {
    try {
      const machineId = param(req, 'machineId');
      const queueService = getQueueService();
      await queueService.clearQueue(machineId);
      res.json({ data: { message: 'Queue cleared' } });
    } catch (error) {
      next(error);
    }
  }
}

export const queueController = new QueueController();
