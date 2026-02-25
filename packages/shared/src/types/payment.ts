export enum TransactionType {
  CREDIT_PURCHASE = 'CREDIT_PURCHASE',
  SONG_PAYMENT = 'SONG_PAYMENT',
  SKIP_QUEUE = 'SKIP_QUEUE',
  REFUND = 'REFUND',
  COMMISSION_PAYOUT = 'COMMISSION_PAYOUT',
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentMethod {
  PIX = 'PIX',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  WALLET = 'WALLET',
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  status: TransactionStatus;
  paymentMethod?: PaymentMethod | null;
  externalId?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
  walletId?: string | null;
}

export interface PixTopupRequest {
  amount: number;
}

export interface PixTopupResponse {
  transactionId: string;
  pixQrCode: string;
  pixQrCodeBase64: string;
  expiresAt: string;
  amount: number;
}

export interface CardTopupRequest {
  amount: number;
}

export interface CardTopupResponse {
  transactionId: string;
  clientSecret: string;
  amount: number;
}

export interface WalletBalance {
  balance: number;
}
