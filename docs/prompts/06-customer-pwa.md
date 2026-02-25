# Prompt 06 — Customer PWA (React Progressive Web App)

## Context
The backend is fully functional: auth, songs, payments, queue, and WebSocket (prompts 01-05). Now build the customer-facing Progressive Web App — the interface customers use to scan a QR code, browse songs, add credits, and queue music at the jukebox.

## Prerequisites
- All backend prompts (01-05) completed
- Vite + React + TypeScript skeleton from prompt 01

## Task
Build the complete customer PWA with offline support, real-time queue updates, payment integration, and installability.

## User Flow

```
1. Customer sees QR code on jukebox screen or table
2. Scans QR → opens PWA in browser (URL includes machineId)
3. First visit: register/login screen
4. After login: jukebox interface with song search, queue, and wallet
5. Customer browses/searches songs → selects one → pays from wallet
6. If wallet empty → top-up via Pix QR or credit card
7. Song appears in queue → real-time updates as queue progresses
8. Browser prompts to "Add to Home Screen" (PWA install)
```

## Routes

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/j/:machineId` | `JukeboxPage` | No (public landing) | QR code entry point, shows machine info |
| `/login` | `LoginPage` | No | Login form |
| `/register` | `RegisterPage` | No | Registration form |
| `/` | `HomePage` | Yes | Main jukebox interface (redirect based on machineId) |
| `/songs` | `SongsPage` | Yes | Browse/search songs |
| `/queue` | `QueuePage` | Yes | Current queue for connected machine |
| `/wallet` | `WalletPage` | Yes | Wallet balance, top-up, transaction history |
| `/wallet/topup` | `TopupPage` | Yes | Credit top-up flow (Pix/Card) |
| `/history` | `HistoryPage` | Yes | Customer's song selection history |
| `/profile` | `ProfilePage` | Yes | Edit profile, logout |

## Page Specifications

### QR Landing Page (`/j/:machineId`)
- Extract `machineId` from URL
- Fetch machine info from API (`GET /api/machines/:id`)
- Display: venue name, machine name, "Welcome to [Venue] Jukebox"
- Two buttons: "Login" and "Register"
- Store `machineId` in Zustand store and `localStorage` for persistence
- If user already logged in, redirect to `/songs`

### Login Page
- Email + password form
- "Remember me" checkbox
- Link to Register page
- On success: store JWT in memory (Zustand), refresh token in httpOnly cookie
- Redirect to `/songs` after login

### Register Page
- Name, email, phone (optional), password, confirm password
- On success: auto-login and redirect to `/songs`
- Create wallet automatically (backend handles this)

### Songs Page (Main Interface)
This is the core screen — design it to feel like a real jukebox.

**Layout:**
```
┌─────────────────────────────────────────┐
│  🎵 [Venue Name] Jukebox      💰 R$XX  │  ← Header with wallet balance
├─────────────────────────────────────────┤
│  🔍 [Search songs, artists...]          │  ← Search bar
├─────────────────────────────────────────┤
│  [Sertanejo] [Funk] [Rock] [Pop] [MPB] │  ← Genre filter chips
├─────────────────────────────────────────┤
│  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │ 🎵 Cover│ │ 🎵 Cover│ │ 🎵 Cover│   │  ← Song grid/list
│  │ Title   │ │ Title   │ │ Title   │   │
│  │ Artist  │ │ Artist  │ │ Artist  │   │
│  │ R$2.00  │ │ R$2.00  │ │ R$2.00  │   │
│  └─────────┘ └─────────┘ └─────────┘   │
│  ... (scrollable)                       │
├─────────────────────────────────────────┤
│  ▶ Now Playing: "Song Name" - Artist    │  ← Now playing bar
│  Queue: 3 songs                         │
├─────────────────────────────────────────┤
│  [🎵Songs] [📋Queue] [💰Wallet] [👤Me] │  ← Bottom navigation
└─────────────────────────────────────────┘
```

**Functionality:**
- **Search**: Debounced search (300ms) → calls `GET /api/songs?search=...`
- **Genre filter**: Clicking a genre chip filters results → `GET /api/songs?genreId=...`
- **Infinite scroll**: Load more songs as user scrolls (pagination)
- **Song card**: Cover art, title, artist, price. Tap to open song detail modal.
- **Song detail modal**: Larger cover, full song info, "Play (R$X.00)" and "Skip Queue (R$X.00)" buttons.
- **Now Playing bar**: Shows currently playing song (from WebSocket), tapping opens Queue page.
- **Wallet balance**: Always visible in header, updates in real-time via WebSocket.

### Song Selection Flow
```typescript
async function handlePlaySong(songId: string, isSkipQueue: boolean = false) {
  const price = isSkipQueue ? venue.songPricing.skipQueuePrice : venue.songPricing.basePrice;

  if (wallet.balance < price) {
    // Show "Insufficient balance" modal with "Add Credits" button
    navigate('/wallet/topup');
    return;
  }

  // Confirm dialog: "Play [Song] for R$X.00?"
  const confirmed = await showConfirmDialog({
    title: isSkipQueue ? 'Skip Queue' : 'Add to Queue',
    message: `${song.title} - ${song.artist.name}`,
    price: formatCurrency(price),
  });

  if (confirmed) {
    const result = await api.post('/queue/add', {
      songId,
      machineId: store.machineId,
      affiliateCode: store.affiliateCode,  // stored from QR code if present
    });
    // Success toast: "Added to queue! Position: #X"
    showToast(`Added to queue! Position: #${result.data.position}`);
  }
}
```

### Queue Page
```
┌─────────────────────────────────────────┐
│  📋 Queue                    3 songs    │
├─────────────────────────────────────────┤
│  ▶ NOW PLAYING                          │
│  ┌─────────────────────────────────────┐│
│  │ 🎵 "Evidências" - Chitãozinho      ││
│  │     Requested by: João  ⏱ 3:45     ││
│  └─────────────────────────────────────┘│
│                                         │
│  NEXT UP                                │
│  ┌─────────────────────────────────────┐│
│  │ 1. "Leão" - Marília Mendonça       ││
│  │    Requested by: Maria  ⏱ 3:22     ││
│  ├─────────────────────────────────────┤│
│  │ 2. "Atrasadinha" - Felipe Araújo   ││
│  │    Requested by: You    ⏱ 2:58     ││
│  ├─────────────────────────────────────┤│
│  │ 3. "Shallow" - Lady Gaga           ││
│  │    Requested by: Carlos ⏱ 3:35     ││
│  └─────────────────────────────────────┘│
└─────────────────────────────────────────┘
```
- Real-time updates via WebSocket (`queue:updated`, `queue:song-playing`, etc.)
- Highlight "Your songs" with different color
- Show estimated wait time (sum of remaining songs' durations)

### Wallet Page
```
┌─────────────────────────────────────────┐
│  💰 Wallet                              │
├─────────────────────────────────────────┤
│          R$ 15,00                       │
│        Current Balance                  │
│                                         │
│    [+ Add Credits]                      │
├─────────────────────────────────────────┤
│  Transaction History                    │
│  ┌─────────────────────────────────────┐│
│  │ ✅ Song: "Evidências"     - R$2.00  ││
│  │    Today, 21:30                     ││
│  ├─────────────────────────────────────┤│
│  │ 💳 Credit Added (Pix)    + R$20.00 ││
│  │    Today, 21:15                     ││
│  ├─────────────────────────────────────┤│
│  │ ✅ Song: "Leão"          - R$2.00  ││
│  │    Yesterday, 23:45                 ││
│  └─────────────────────────────────────┘│
└─────────────────────────────────────────┘
```

### Top-Up Page
```
┌─────────────────────────────────────────┐
│  💳 Add Credits                         │
├─────────────────────────────────────────┤
│  Select amount:                         │
│  [R$5] [R$10] [R$20] [R$50] [Custom]   │
├─────────────────────────────────────────┤
│  Payment method:                        │
│  ┌─────────────┐ ┌─────────────┐       │
│  │  📱 Pix     │ │  💳 Card    │       │
│  └─────────────┘ └─────────────┘       │
├─────────────────────────────────────────┤
│  [PIX selected → show QR code]         │
│  [Card selected → show Stripe form]    │
└─────────────────────────────────────────┘
```

**Pix flow:**
1. User selects amount → clicks "Pay with Pix"
2. Call `POST /api/wallet/topup/pix` → receive QR code
3. Show QR code image + copy-paste code
4. Listen for WebSocket event `payment:confirmed`
5. On confirmation → show success, update balance, redirect to songs

**Card flow:**
1. User selects amount → clicks "Pay with Card"
2. Call `POST /api/wallet/topup/card` → receive Stripe clientSecret
3. Show Stripe Elements card form (use `@stripe/react-stripe-js`)
4. User submits → Stripe processes → webhook confirms
5. Listen for WebSocket event `payment:confirmed`
6. On confirmation → show success, update balance, redirect to songs

## State Management (Zustand)

```typescript
// store/useStore.ts
interface JukeboxStore {
  // Auth
  user: User | null;
  accessToken: string | null;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;

  // Machine context
  machineId: string | null;
  venue: Venue | null;
  setMachine: (machineId: string, venue: Venue) => void;

  // Wallet
  walletBalance: number;
  setWalletBalance: (balance: number) => void;

  // Queue
  queue: QueueItem[];
  nowPlaying: QueueItem | null;
  setQueue: (queue: QueueItem[]) => void;

  // Affiliate
  affiliateCode: string | null;
  setAffiliateCode: (code: string) => void;
}
```

## WebSocket Client Integration

```typescript
// services/socket.ts
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectSocket(token: string, machineId: string) {
  socket = io(import.meta.env.VITE_API_URL, {
    auth: { token },
  });

  socket.on('connect', () => {
    socket.emit('join:machine', machineId);
  });

  // Queue events
  socket.on('queue:updated', ({ queue }) => useStore.getState().setQueue(queue));
  socket.on('queue:song-playing', ({ item }) => { /* update now playing */ });

  // Wallet events
  socket.on('wallet:updated', ({ balance }) => useStore.getState().setWalletBalance(balance));
  socket.on('payment:confirmed', ({ amount }) => { /* show success toast */ });
  socket.on('payment:failed', ({ reason }) => { /* show error toast */ });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
```

## PWA Configuration

### Service Worker (Workbox via vite-plugin-pwa)
```typescript
// vite.config.ts
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            // Cache song cover images
            urlPattern: /\/covers\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'covers', expiration: { maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 } },
          },
          {
            // Cache API responses (songs list) — network first
            urlPattern: /\/api\/songs/i,
            handler: 'NetworkFirst',
            options: { cacheName: 'songs-api', expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 } },
          },
        ],
      },
      manifest: {
        name: 'Jukebox',
        short_name: 'Jukebox',
        description: 'Digital Jukebox - Select and play your favorite songs',
        theme_color: '#1a1a2e',
        background_color: '#1a1a2e',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
```

### Offline Behavior
- App shell (HTML, CSS, JS) cached by Service Worker — app loads offline
- Song catalog cached with NetworkFirst strategy — shows last known data offline
- Queue state persisted to `localStorage` via Zustand persist middleware
- When offline: show banner "You're offline — some features may be unavailable"
- Payment buttons disabled when offline
- Queue view continues to show last known state

## API Client

```typescript
// services/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + '/api',
});

// Attach JWT to all requests
api.interceptors.request.use((config) => {
  const token = useStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 → refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/api/auth/refresh`, {}, { withCredentials: true });
        useStore.getState().setAuth(data.user, data.accessToken);
        error.config.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(error.config);  // Retry original request
      } catch {
        useStore.getState().clearAuth();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
```

## UI/UX Requirements

- **Dark theme** by default (jukebox aesthetic — dark background, neon/bright accents)
- **Color palette**: Dark navy (#1a1a2e), purple accent (#6c63ff), green for success, red for errors
- **Mobile-first**: Designed for phones (320px-428px width). Responsive up to tablets.
- **Touch-friendly**: Minimum tap targets 44x44px, generous spacing
- **Loading states**: Skeleton loaders for song lists, spinner for payments
- **Error states**: Clear error messages with retry buttons
- **Toast notifications**: For success/error feedback (use `react-hot-toast` or similar)
- **Animations**: Subtle transitions for page changes, queue updates, and modals
- Use **Tailwind CSS** or **CSS Modules** — no component library dependency

## Acceptance Criteria
- [ ] QR code URL (`/j/:machineId`) loads machine info and allows login/register
- [ ] Song search returns results with debounced input
- [ ] Genre filtering works correctly
- [ ] Song selection deducts wallet balance and adds to queue
- [ ] Insufficient balance redirects to top-up flow
- [ ] Pix top-up shows QR code and confirms payment in real-time
- [ ] Card top-up processes via Stripe Elements
- [ ] Queue page updates in real-time as songs are added/played
- [ ] PWA is installable (Add to Home Screen prompt)
- [ ] App loads offline with cached shell and last known data
- [ ] Wallet balance updates in real-time across all pages
- [ ] Bottom navigation works smoothly between pages
- [ ] All forms have proper validation and error handling

## Do NOT
- Do not implement affiliate dashboard (that's prompt 08)
- Do not implement admin features in the customer PWA
- Do not implement WhatsApp integration
- Do not implement paid silence, voice messages, or reactions (post-MVP features)
- Do not use a heavy UI component library (Material UI, Ant Design, etc.) — keep it lightweight
