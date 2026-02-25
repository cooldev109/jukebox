import Stripe from 'stripe';
import { env } from '../../../config/env.js';

const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY)
  : null;

export const stripeProvider = {
  createPaymentIntent: async (amount: number, metadata: Record<string, string>) => {
    if (!stripe) throw new Error('Stripe not configured');
    return stripe.paymentIntents.create({
      amount,
      currency: 'brl',
      metadata,
      payment_method_types: ['card'],
    });
  },

  verifyWebhookSignature: (payload: Buffer, signature: string) => {
    if (!stripe) throw new Error('Stripe not configured');
    if (!env.STRIPE_WEBHOOK_SECRET) throw new Error('Stripe webhook secret not configured');
    return stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
  },
};
