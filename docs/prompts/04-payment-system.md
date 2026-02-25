# Prompt 04 — Payment System (Pix, Cards, Wallet, Commissions)

## Context
The core backend API is running (prompt 03). Now implement the complete payment flow: customers add credits to their wallet via Pix or credit card, then spend credits to select songs. Commissions are automatically calculated and distributed to affiliates and bar owners.

## Prerequisites
- Prompt 03 completed (auth, users, songs, venues, machines APIs)
- Stripe account (test mode) with API keys
- Pix payment provider account (EfiPay, Mercado Pago, or Asaas — choose one with good sandbox)

## Task
Implement the full payment lifecycle: wallet top-up, song purchase, commission distribution, and revenue tracking.

## Payment Flow

### Customer Journey
```
1. Customer scans QR code → opens PWA → registers/logs in
2. Customer browses songs → selects one → app checks wallet balance
3. If balance < song price → redirect to "Add Credits" flow
4. Add Credits:
   a. Customer chooses amount (R$5, R$10, R$20, R$50, or custom)
   b. Customer chooses payment method (Pix or credit card)
   c. PIX: generate QR code → customer scans with bank app → webhook confirms
   d. CARD: Stripe Checkout or Payment Intent → customer enters card → webhook confirms
   e. On confirmation → wallet balance increases
5. Customer taps "Play" → wallet balance decreases by song price → song added to queue
6. Commission calculated and recorded for affiliate (if applicable)
```

### Money Flow (per song purchase)
```
Customer pays R$2.00 for a song:
├── Platform (admin) gets: R$2.00 × 30% = R$0.60
├── Bar owner gets:        R$2.00 × 50% = R$1.00
└── Affiliate gets:        R$2.00 × 20% = R$0.40
    (percentages from venue's CommissionConfig)
```

## API Endpoints

### Wallet Module (`/api/wallet/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/balance` | Authenticated | Get current wallet balance |
| GET | `/transactions` | Authenticated | List own transactions (paginated) |
| POST | `/topup/pix` | CUSTOMER | Generate Pix payment for wallet top-up |
| POST | `/topup/card` | CUSTOMER | Create Stripe payment intent for top-up |
| POST | `/webhooks/pix` | Public (verified) | Pix provider webhook |
| POST | `/webhooks/stripe` | Public (verified) | Stripe webhook |

### Payment Endpoints Detail

#### POST `/api/wallet/topup/pix`
Request:
```json
{
  "amount": 1000  // R$10.00 in cents
}
```
Response:
```json
{
  "data": {
    "transactionId": "uuid",
    "pixQrCode": "00020126580014br.gov.bcb.pix...",  // Pix copy-paste code
    "pixQrCodeBase64": "data:image/png;base64,...",   // QR code image
    "expiresAt": "2026-02-23T15:30:00Z",              // 30 min expiry
    "amount": 1000
  }
}
```

Implementation:
```typescript
async createPixTopup(userId: string, amount: number) {
  // 1. Validate minimum amount (R$1.00 = 100 cents)
  // 2. Create Transaction record with status PENDING
  // 3. Call Pix provider API to generate QR code
  //    - Set expiration to 30 minutes
  //    - Include transactionId in metadata for webhook matching
  // 4. Return QR code data to customer
}
```

#### POST `/api/wallet/topup/card`
Request:
```json
{
  "amount": 2000  // R$20.00 in cents
}
```
Response:
```json
{
  "data": {
    "transactionId": "uuid",
    "clientSecret": "pi_xxx_secret_xxx",  // Stripe PaymentIntent client secret
    "amount": 2000
  }
}
```

Implementation:
```typescript
async createCardTopup(userId: string, amount: number) {
  // 1. Validate minimum amount
  // 2. Create Transaction record with status PENDING
  // 3. Create Stripe PaymentIntent
  //    - amount in cents
  //    - currency: 'brl'
  //    - metadata: { transactionId, userId }
  // 4. Return client secret for frontend Stripe Elements
}
```

### Webhook Handlers

#### POST `/api/wallet/webhooks/stripe`
```typescript
async handleStripeWebhook(req: Request) {
  // 1. Verify Stripe signature (req.headers['stripe-signature'])
  // 2. Parse event
  // 3. Handle 'payment_intent.succeeded':
  //    a. Find Transaction by externalId (PaymentIntent ID)
  //    b. Update Transaction status to COMPLETED
  //    c. Credit wallet: wallet.balance += amount
  //    d. Emit WebSocket event to customer: 'wallet:updated'
  // 4. Handle 'payment_intent.payment_failed':
  //    a. Update Transaction status to FAILED
  //    b. Emit WebSocket event: 'payment:failed'
}
```

#### POST `/api/wallet/webhooks/pix`
```typescript
async handlePixWebhook(req: Request) {
  // 1. Verify webhook signature (provider-specific)
  // 2. Parse payment confirmation
  // 3. Find Transaction by externalId
  // 4. Update Transaction status to COMPLETED
  // 5. Credit wallet
  // 6. Emit WebSocket event: 'wallet:updated'
}
```

### Song Purchase (`/api/queue/` — also used by prompt 05)

#### POST `/api/queue/add`
Request:
```json
{
  "songId": "uuid",
  "machineId": "uuid",
  "affiliateCode": "ABC123"  // optional
}
```

Implementation:
```typescript
async purchaseSong(userId: string, songId: string, machineId: string, affiliateCode?: string) {
  // Use a database transaction for atomicity
  return prisma.$transaction(async (tx) => {
    // 1. Get venue pricing for this machine's venue
    const machine = await tx.machine.findUnique({ where: { id: machineId }, include: { venue: { include: { songPricing: true, commissionConfig: true } } } });
    const price = machine.venue.songPricing.basePrice;

    // 2. Check wallet balance
    const wallet = await tx.wallet.findUnique({ where: { userId } });
    if (wallet.balance < price) throw new AppError(402, 'Insufficient balance');

    // 3. Deduct from wallet
    await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { decrement: price } } });

    // 4. Create SONG_PAYMENT transaction
    const transaction = await tx.transaction.create({
      data: {
        type: 'SONG_PAYMENT',
        amount: price,
        status: 'COMPLETED',
        paymentMethod: 'WALLET',
        userId,
        walletId: wallet.id,
        description: `Song: ${song.title}`,
      },
    });

    // 5. Calculate and record commissions
    const config = machine.venue.commissionConfig;
    if (affiliateCode && config) {
      const affiliate = await tx.affiliate.findUnique({ where: { qrCode: affiliateCode } });
      if (affiliate && affiliate.isActive) {
        const commission = Math.floor(price * config.affiliateRate);
        await tx.affiliateEarning.create({
          data: {
            amount: commission,
            affiliateId: affiliate.id,
            transactionId: transaction.id,
          },
        });
      }
    }

    // 6. Add to queue (get next position)
    const lastItem = await tx.queueItem.findFirst({
      where: { machineId, status: { in: ['WAITING', 'PLAYING'] } },
      orderBy: { position: 'desc' },
    });
    const nextPosition = (lastItem?.position ?? 0) + 1;

    const queueItem = await tx.queueItem.create({
      data: {
        songId,
        machineId,
        userId,
        position: nextPosition,
        status: 'WAITING',
      },
      include: { song: { include: { artist: true } } },
    });

    // 7. Return queue item (caller emits WebSocket event)
    return queueItem;
  });
}
```

### Skip Queue Purchase

#### POST `/api/queue/skip`
Request:
```json
{
  "songId": "uuid",
  "machineId": "uuid",
  "affiliateCode": "ABC123"
}
```

Implementation:
- Same as `purchaseSong` but uses `skipQueuePrice` instead of `basePrice`
- Sets `isSkipQueue = true` on the queue item
- Inserts at position 1 (or after currently playing song) and shifts all other waiting items down

## Payment Service Architecture

```
apps/backend/src/modules/payments/
├── payments.routes.ts
├── payments.controller.ts
├── payments.service.ts       # Main payment orchestration
├── payments.validation.ts    # Zod schemas
├── providers/
│   ├── stripe.provider.ts    # Stripe API wrapper
│   └── pix.provider.ts       # Pix API wrapper
└── commission.service.ts     # Commission calculation logic
```

### Stripe Provider
```typescript
// providers/stripe.provider.ts
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const stripeProvider = {
  createPaymentIntent: async (amount: number, metadata: Record<string, string>) => {
    return stripe.paymentIntents.create({
      amount,
      currency: 'brl',
      metadata,
      payment_method_types: ['card'],
    });
  },

  verifyWebhookSignature: (payload: Buffer, signature: string) => {
    return stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  },
};
```

### Pix Provider
```typescript
// providers/pix.provider.ts
// Abstract interface — implement for your chosen provider (EfiPay, Mercado Pago, etc.)
export interface PixProvider {
  createCharge(amount: number, expiresInSeconds: number, metadata: Record<string, string>): Promise<{
    txid: string;
    qrCode: string;        // Copy-paste code
    qrCodeBase64: string;   // QR image
    expiresAt: Date;
  }>;
  verifyWebhook(payload: unknown, headers: Record<string, string>): boolean;
}
```

### Commission Service
```typescript
// commission.service.ts
export async function calculateCommissions(
  transactionId: string,
  amount: number,
  venueId: string,
  affiliateCode?: string
) {
  const config = await prisma.commissionConfig.findUnique({ where: { venueId } });
  if (!config) return;

  const splits = {
    platform: Math.floor(amount * config.platformRate),
    barOwner: Math.floor(amount * config.barOwnerRate),
    affiliate: 0,
  };

  if (affiliateCode) {
    const affiliate = await prisma.affiliate.findUnique({ where: { qrCode: affiliateCode } });
    if (affiliate?.isActive) {
      splits.affiliate = Math.floor(amount * config.affiliateRate);
      await prisma.affiliateEarning.create({
        data: {
          amount: splits.affiliate,
          affiliateId: affiliate.id,
          transactionId,
        },
      });
    }
  }

  return splits;
}
```

## Revenue Stats Endpoint

### GET `/api/venues/:id/stats`
Query params: `period=daily|monthly|yearly`, `from=2026-01-01`, `to=2026-02-23`

Response:
```json
{
  "data": {
    "totalRevenue": 150000,      // R$1,500.00
    "totalTransactions": 750,
    "platformShare": 45000,
    "barOwnerShare": 75000,
    "affiliateShare": 30000,
    "breakdown": [
      { "date": "2026-02-23", "revenue": 5000, "transactions": 25 },
      { "date": "2026-02-22", "revenue": 7200, "transactions": 36 }
    ]
  }
}
```

Implementation uses PostgreSQL aggregation:
```sql
SELECT
  DATE(created_at) as date,
  SUM(amount) as revenue,
  COUNT(*) as transactions
FROM transactions
WHERE type = 'SONG_PAYMENT'
  AND status = 'COMPLETED'
  AND created_at BETWEEN $from AND $to
GROUP BY DATE(created_at)
ORDER BY date DESC;
```

## Security Requirements

1. **Webhook verification**: Always verify Stripe signature and Pix provider signature. Never trust unverified webhooks.
2. **Idempotency**: Webhooks may fire multiple times. Use `externalId` to prevent double-crediting wallets.
3. **Atomic transactions**: All wallet operations use Prisma `$transaction` to prevent race conditions.
4. **Amount validation**: Minimum top-up R$1.00, maximum R$500.00. All amounts in cents (integers).
5. **Rate limiting**: Max 5 payment requests per minute per user.
6. **Stripe raw body**: Express must parse Stripe webhook body as raw buffer (not JSON) for signature verification. Use `express.raw({ type: 'application/json' })` on the webhook route.

## Acceptance Criteria
- [ ] Customer can generate a Pix QR code for wallet top-up
- [ ] Customer can create a Stripe PaymentIntent for card top-up
- [ ] Stripe webhook correctly credits wallet on successful payment
- [ ] Pix webhook correctly credits wallet on successful payment
- [ ] Duplicate webhook calls do not double-credit the wallet (idempotency)
- [ ] Customer can purchase a song (wallet deducted, queue item created)
- [ ] Customer with insufficient balance gets clear 402 error
- [ ] Skip queue works with correct pricing and queue repositioning
- [ ] Commission is calculated and recorded for affiliate purchases
- [ ] Revenue stats endpoint returns correct aggregated data
- [ ] All monetary values are in cents (no floating point)
- [ ] Webhook endpoints reject requests with invalid signatures

## Do NOT
- Do not implement crypto payments (post-MVP)
- Do not implement automatic payouts to bar owners/affiliates (post-MVP, manual for now)
- Do not implement subscription/recurring payments
- Do not store raw credit card numbers (Stripe handles PCI compliance)
- Do not implement refund flow yet (handle manually via Stripe dashboard for MVP)
