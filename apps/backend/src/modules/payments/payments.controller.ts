import { Request, Response, NextFunction } from 'express';
import { paymentService } from './payments.service.js';

export class PaymentController {
  async getBalance(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.getBalance(req.user!.userId);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async getTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const perPage = Math.min(parseInt(req.query.perPage as string) || 20, 100);
      const result = await paymentService.getTransactions(req.user!.userId, page, perPage);
      res.json(result);
    } catch (error) {
      next(error);
    }
  }

  async createPixTopup(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.createPixTopup(req.user!.userId, req.body.amount);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async createCardTopup(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.createCardTopup(req.user!.userId, req.body.amount);
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async stripeWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const signature = req.headers['stripe-signature'] as string;
      if (!signature) {
        res.status(400).json({ error: 'Missing stripe-signature header' });
        return;
      }
      await paymentService.handleStripeWebhook(req.body as Buffer, signature);
      res.json({ received: true });
    } catch (error) {
      next(error);
    }
  }

  async pixWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      await paymentService.handlePixWebhook(req.body);
      res.json({ received: true });
    } catch (error) {
      next(error);
    }
  }

  async purchaseSong(req: Request, res: Response, next: NextFunction) {
    try {
      const { songId, machineId, affiliateCode } = req.body;
      const result = await paymentService.purchaseSong(
        req.user!.userId,
        songId,
        machineId,
        false,
        affiliateCode
      );
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async skipQueue(req: Request, res: Response, next: NextFunction) {
    try {
      const { songId, machineId, affiliateCode } = req.body;
      const result = await paymentService.purchaseSong(
        req.user!.userId,
        songId,
        machineId,
        true,
        affiliateCode
      );
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  }
}

export const paymentController = new PaymentController();
