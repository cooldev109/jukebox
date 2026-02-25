import { env } from '../../../config/env.js';
import { logger } from '../../../utils/logger.js';

export interface PixChargeResult {
  txid: string;
  qrCode: string;
  qrCodeBase64: string;
  expiresAt: Date;
}

export const pixProvider = {
  createCharge: async (
    amount: number,
    expiresInSeconds: number,
    metadata: Record<string, string>
  ): Promise<PixChargeResult> => {
    if (!env.PIX_API_KEY || !env.PIX_API_URL || env.PIX_API_KEY.startsWith('your-')) {
      // Development mock - return fake Pix data
      logger.warn('Pix provider not configured, returning mock data');
      const txid = `pix_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      return {
        txid,
        qrCode: `00020126580014br.gov.bcb.pix0136${txid}520400005303986540${(amount / 100).toFixed(2)}5802BR5913JukeboxApp6008SaoPaulo62070503***6304`,
        qrCodeBase64: '', // Would be real QR image in production
        expiresAt: new Date(Date.now() + expiresInSeconds * 1000),
      };
    }

    // Real Pix API integration would go here
    // This is a placeholder for EfiPay/Mercado Pago/Asaas API call
    try {
      const response = await fetch(`${env.PIX_API_URL}/v2/cob`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${env.PIX_API_KEY}`,
        },
        body: JSON.stringify({
          calendario: { expiracao: expiresInSeconds },
          valor: { original: (amount / 100).toFixed(2) },
          chave: 'jukebox@pix.com',
          infoAdicionais: Object.entries(metadata).map(([nome, valor]) => ({ nome, valor })),
        }),
      });

      if (!response.ok) {
        throw new Error(`Pix API error: ${response.status}`);
      }

      const data = await response.json() as { txid: string; location: string; pixCopiaECola?: string };
      return {
        txid: data.txid,
        qrCode: data.pixCopiaECola || data.location,
        qrCodeBase64: '', // Fetch QR image from location URL
        expiresAt: new Date(Date.now() + expiresInSeconds * 1000),
      };
    } catch (error) {
      logger.error('Pix charge creation failed', error);
      throw error;
    }
  },

  verifyWebhook: (_payload: unknown, _headers: Record<string, string>): boolean => {
    // Implement provider-specific signature verification
    // For MVP, return true (will be tightened before production)
    return true;
  },
};
