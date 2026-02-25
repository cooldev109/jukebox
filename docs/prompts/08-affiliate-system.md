# Prompt 08 — Affiliate System (Commissions, QR Codes, Dashboard)

## Context
The admin dashboard is built (prompt 07). Now implement the affiliate system — bartenders, waitresses, and promoters who earn commissions by driving customers to the jukebox. Each affiliate gets a unique QR code/referral link. When a customer scans their code and makes purchases, the affiliate earns a percentage.

## Prerequisites
- Prompts 01-07 completed (backend, payments, commission logic, admin dashboard)

## Task
Implement affiliate registration, QR code generation, commission tracking, and the affiliate dashboard view.

## How Affiliates Work

### Flow
```
1. Bar owner or admin creates an affiliate (bartender, waitress, promoter)
2. Affiliate receives a unique QR code and referral link
3. Affiliate shares QR code with customers (shows from phone, printed card, etc.)
4. Customer scans QR code → opens PWA with affiliate code embedded in URL
5. Customer's purchases during that session are linked to the affiliate
6. Commission is calculated and credited to affiliate's earnings record
7. Affiliate can view their earnings in real-time via their dashboard
```

### Affiliate Code in URL
When customer scans affiliate QR:
```
https://jukebox.app/j/{machineId}?ref={affiliateCode}
```
- Customer PWA stores `affiliateCode` in Zustand store + `localStorage`
- All subsequent `POST /api/queue/add` calls include `affiliateCode`
- Code persists for the session (until browser is closed or customer manually clears)

### Commission Calculation
Already implemented in prompt 04 (`commission.service.ts`). This prompt adds the UI and management layer.

Per-song commission:
```
Song price: R$2.00
Affiliate rate: 20% (configurable per venue)
Affiliate earns: R$0.40 per song purchased via their code
```

Venue referral bonus (when affiliate brings a new bar):
```
New bar signs up via affiliate's referral code
Affiliate earns X% of that bar's revenue for Y months
(configurable: 50-100% of platform share, 1-6 months)
```

## API Endpoints

### Affiliate Management (`/api/affiliates/`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | ADMIN, BAR_OWNER | List affiliates (filtered by venue for BAR_OWNER) |
| GET | `/:id` | ADMIN, BAR_OWNER, AFFILIATE(self) | Get affiliate details |
| POST | `/` | ADMIN, BAR_OWNER | Create new affiliate |
| PATCH | `/:id` | ADMIN, BAR_OWNER | Update affiliate (commission rate, active status) |
| DELETE | `/:id` | ADMIN | Deactivate affiliate |
| GET | `/:id/earnings` | ADMIN, BAR_OWNER, AFFILIATE(self) | Get earnings history |
| GET | `/:id/stats` | ADMIN, BAR_OWNER, AFFILIATE(self) | Get earnings summary |
| GET | `/my` | AFFILIATE | Get own affiliate profile |
| GET | `/my/earnings` | AFFILIATE | Get own earnings |
| GET | `/my/stats` | AFFILIATE | Get own stats |
| GET | `/my/qrcode` | AFFILIATE | Get own QR code image |

### POST `/api/affiliates/` — Create Affiliate

Request:
```json
{
  "userId": "uuid",       // Existing user to make affiliate, OR:
  "email": "new@email.com", // Create new user + affiliate
  "name": "Maria",
  "phone": "+5511999...",
  "venueId": "uuid",
  "commissionRate": 0.20  // Optional, defaults to venue config
}
```

Implementation:
```typescript
async createAffiliate(data: CreateAffiliateDto) {
  return prisma.$transaction(async (tx) => {
    // 1. Create user if not existing
    let user;
    if (data.userId) {
      user = await tx.user.findUnique({ where: { id: data.userId } });
    } else {
      user = await tx.user.create({
        data: {
          email: data.email,
          name: data.name,
          phone: data.phone,
          passwordHash: await hash(generateTempPassword()),
          role: 'AFFILIATE',
        },
      });
      // Also create wallet for the affiliate
      await tx.wallet.create({ data: { userId: user.id } });
    }

    // 2. Generate unique QR code (short alphanumeric)
    const qrCode = generateUniqueCode(8); // e.g., "AB12CD34"

    // 3. Create affiliate record
    const affiliate = await tx.affiliate.create({
      data: {
        userId: user.id,
        venueId: data.venueId,
        qrCode,
        commissionRate: data.commissionRate || 0.20,
      },
    });

    return affiliate;
  });
}
```

### GET `/api/affiliates/:id/stats`

Response:
```json
{
  "data": {
    "totalEarnings": 15000,      // R$150.00 total all time
    "todayEarnings": 2400,       // R$24.00 today
    "monthEarnings": 12000,      // R$120.00 this month
    "totalCustomers": 45,        // Unique customers via code
    "totalSongs": 120,           // Songs purchased via code
    "earningsByDay": [
      { "date": "2026-02-23", "amount": 2400, "songs": 12 },
      { "date": "2026-02-22", "amount": 3600, "songs": 18 }
    ]
  }
}
```

## QR Code Generation

Use `qrcode` npm package to generate QR codes:

```typescript
import QRCode from 'qrcode';

async function generateAffiliateQR(affiliateCode: string, machineId: string): Promise<string> {
  const url = `${process.env.APP_URL}/j/${machineId}?ref=${affiliateCode}`;
  const qrDataUrl = await QRCode.toDataURL(url, {
    width: 400,
    margin: 2,
    color: { dark: '#1a1a2e', light: '#ffffff' },
  });
  return qrDataUrl; // base64 PNG
}
```

The affiliate can:
- View their QR code in the dashboard
- Download it as a PNG image
- Get the raw referral link to share

## Affiliate Dashboard View

The affiliate dashboard is a section within the **admin dashboard app** (prompt 07), accessible when the logged-in user has role `AFFILIATE`.

### Affiliate Home (`/`) — When role is AFFILIATE

```
┌─────────────────────────────────────────────────────────────┐
│  🤝 My Earnings                              [👤 Maria]    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐│
│  │  R$ 24,00      │  │  R$ 120,00     │  │  R$ 1.500,00  ││
│  │  Today         │  │  This Month    │  │  All Time     ││
│  └────────────────┘  └────────────────┘  └────────────────┘│
│                                                             │
│  [Bar chart: daily earnings this month]                     │
│                                                             │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  📱 My QR Code                                          ││
│  │  ┌──────────┐                                           ││
│  │  │ [QR IMG] │  Code: AB12CD34                           ││
│  │  │          │  Link: jukebox.app/j/xxx?ref=AB12CD34     ││
│  │  └──────────┘  [Download QR] [Copy Link]                ││
│  └─────────────────────────────────────────────────────────┘│
│                                                             │
│  Recent Earnings                                            │
│  ┌─────────────────────────────────────────────────────────┐│
│  │ ✅ Commission: "Evidências"       + R$0.40   21:30     ││
│  │ ✅ Commission: "Leão"             + R$0.40   21:25     ││
│  │ ✅ Commission: "Skip Queue"       + R$1.00   21:20     ││
│  └─────────────────────────────────────────────────────────┘│
│                                                             │
│  ┌─────────────────────────────────────────────────────────┐│
│  │  📢 [Admin-configurable banner message area]            ││
│  │  "Indique novos bares e ganhe até 100% da comissão      ││
│  │   por 6 meses! Fale com a gente."                       ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

### Affiliate-Visible Sections
- **My Earnings**: Summary cards (today, month, all time)
- **Earnings Chart**: Daily earnings bar chart
- **My QR Code**: QR image, code text, downloadable PNG, copyable link
- **Recent Earnings**: List of recent commission transactions
- **Banner**: Admin-configurable promotional message (stored in venue or platform settings)
- **Song Selection**: Affiliates can also select songs (they have the customer interface too)

### Real-Time Earnings
When a customer linked to this affiliate makes a purchase:
```typescript
// In commission.service.ts, after recording earning:
io.to(`user:${affiliate.userId}`).emit('affiliate:earning', {
  amount: commissionAmount,
  songTitle: song.title,
  timestamp: new Date(),
});
```

The affiliate dashboard listens for this event and updates the earnings display instantly.

## Admin View of Affiliates (`/affiliates` in admin dashboard)

```
┌─────────────────────────────────────────────────────────────┐
│  Affiliates                    [Venue: All ▼] [+ Create]    │
├─────────────────────────────────────────────────────────────┤
│  ┌────────────┬──────────┬────────┬───────────┬───────────┐│
│  │ Name       │ Venue    │ Rate   │ Month Rev │ Status    ││
│  ├────────────┼──────────┼────────┼───────────┼───────────┤│
│  │ Maria S.   │ Bar Zé   │ 20%    │ R$120.00  │ 🟢 Active ││
│  │ Pedro L.   │ Bar Zé   │ 25%    │ R$85.00   │ 🟢 Active ││
│  │ Ana R.     │ Boteco   │ 20%    │ R$0.00    │ 🔴 Inactive│
│  └────────────┴──────────┴────────┴───────────┴───────────┘│
└─────────────────────────────────────────────────────────────┘
```

Click on affiliate → detail page with:
- Full earnings history
- Commission rate editor (admin can adjust)
- Active/inactive toggle
- Customer count and song count attributed to them

## Configurable Banner System

Simple key-value in the database for admin-configurable messages:

```prisma
model PlatformSetting {
  id    String @id @default(uuid())
  key   String @unique
  value String

  @@index([key])
}
```

Settings used:
- `affiliate_banner_message` — promotional text shown on affiliate dashboard
- `customer_banner_message` — promotional text shown on customer PWA (optional)

Admin can edit these from `/settings` page.

## Acceptance Criteria
- [ ] Admin/bar owner can create new affiliates
- [ ] Each affiliate gets a unique QR code and referral link
- [ ] Customer scanning affiliate QR gets the affiliate code embedded in session
- [ ] Purchases made with affiliate code generate commission records
- [ ] Affiliate can view their earnings (today, month, all time)
- [ ] Affiliate can download their QR code as PNG
- [ ] Earnings update in real-time when linked customer makes a purchase
- [ ] Admin can view all affiliates with earnings summaries
- [ ] Admin can adjust commission rates per affiliate
- [ ] Admin can activate/deactivate affiliates
- [ ] Admin-configurable banner displays on affiliate dashboard
- [ ] Bar owner can only see/manage affiliates for their venue

## Do NOT
- Do not implement automatic payouts (manual process for MVP via bank transfer)
- Do not implement venue referral bonus system (post-MVP — requires separate tracking)
- Do not implement affiliate tiers or gamification
- Do not implement affiliate chat or messaging
