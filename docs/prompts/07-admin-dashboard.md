# Prompt 07 — Admin & Bar Owner Dashboard

## Context
The backend and customer PWA are built (prompts 01-06). Now build the admin dashboard — a separate React app used by machine owners (ADMIN), their employees (EMPLOYEE), and bar owners (BAR_OWNER) to monitor machines, track revenue, manage pricing, and receive alerts.

## Prerequisites
- All backend prompts (01-05) completed
- Vite + React + TypeScript skeleton for admin-dashboard from prompt 01

## Task
Build the admin dashboard with role-based views, real-time machine monitoring, revenue analytics, and alert management.

## Role-Based Access

| Feature | ADMIN | EMPLOYEE | BAR_OWNER |
|---------|-------|----------|-----------|
| View all venues/machines | Yes | Yes (assigned region) | Own venue only |
| Revenue/billing data | Yes (all) | No | Own venue only |
| Revenue requires password | Yes | N/A | Yes |
| Machine monitoring | All machines | Regional machines | Own machines |
| Alerts & error history | All | Regional | Own |
| Change song pricing | Yes | No | Own venue |
| Change commission rates | Yes | No | No |
| Manage users (create staff) | Yes | No | No |
| Register new venues | Yes | No | No |
| Register new machines | Yes | No | No |
| View affiliate commissions | Yes | No | Own venue affiliates |

## Routes

| Route | Component | Roles | Description |
|-------|-----------|-------|-------------|
| `/login` | `LoginPage` | Public | Admin login |
| `/` | `DashboardPage` | All | Overview with key metrics |
| `/machines` | `MachinesPage` | All | Machine list with status |
| `/machines/:id` | `MachineDetailPage` | All | Single machine detail + alerts |
| `/venues` | `VenuesPage` | ADMIN, EMPLOYEE | All venues list |
| `/venues/:id` | `VenueDetailPage` | ADMIN, BAR_OWNER | Venue settings + pricing |
| `/revenue` | `RevenuePage` | ADMIN, BAR_OWNER | Revenue analytics (password-gated) |
| `/users` | `UsersPage` | ADMIN | User management |
| `/users/create` | `CreateUserPage` | ADMIN | Create staff / bar owner |
| `/affiliates` | `AffiliatesPage` | ADMIN, BAR_OWNER | Affiliate list + commissions |
| `/alerts` | `AlertsPage` | All | Alert history + management |
| `/settings` | `SettingsPage` | ADMIN | Platform settings |

## Page Specifications

### Dashboard Overview (`/`)

```
┌─────────────────────────────────────────────────────────────┐
│  Jukebox Admin                    [🔔 3 alerts] [👤 Admin] │
├────────────────────────┬────────────────────────────────────┤
│                        │                                    │
│  Machines Overview     │  Today's Revenue                   │
│  ┌────┐ ┌────┐ ┌────┐│  ┌──────────────────────────────┐  │
│  │ 12 │ │  2 │ │  1 ││  │  R$ 1.250,00                 │  │
│  │ 🟢 │ │ 🔵 │ │ 🔴 ││  │  ▲ 15% vs yesterday          │  │
│  │Onli│ │Offl│ │Erro││  │  [Bar chart: hourly revenue]  │  │
│  └────┘ └────┘ └────┘│  └──────────────────────────────┘  │
│                        │                                    │
│  Recent Alerts         │  Top Songs Today                   │
│  ┌────────────────────┐│  ┌──────────────────────────────┐  │
│  │🔴 Machine #3 offline│  │ 1. Evidências - 23 plays     │  │
│  │🔴 Payment err #7   ││  │ 2. Leão - 18 plays          │  │
│  │🟣 Bar Sul offline  ││  │ 3. Shallow - 15 plays       │  │
│  └────────────────────┘│  └──────────────────────────────┘  │
└────────────────────────┴────────────────────────────────────┘
```

**Dashboard metrics (fetched on load + real-time via WebSocket):**
- Total machines by status (online/offline/error/maintenance)
- Today's revenue (total + comparison to yesterday)
- Active alerts count
- Songs played today
- Active customers today

### Machines Page (`/machines`)

```
┌─────────────────────────────────────────────────────────────┐
│  Machines                     [Filter: All ▼] [Search...]   │
├─────────────────────────────────────────────────────────────┤
│  ┌─────┬────────────────┬──────────────┬────────┬─────────┐│
│  │ St  │ Machine        │ Venue        │ City   │ Actions ││
│  ├─────┼────────────────┼──────────────┼────────┼─────────┤│
│  │ 🟢  │ Jukebox 1      │ Bar do Zé    │ SP     │ [View]  ││
│  │ 🟢  │ Jukebox 2      │ Bar do Zé    │ SP     │ [View]  ││
│  │ 🔵  │ Jukebox 1      │ Boteco Sul   │ POA    │ [View]  ││
│  │ 🔴  │ Jukebox 1      │ Club Norte   │ RJ     │ [View]  ││
│  └─────┴────────────────┴──────────────┴────────┴─────────┘│
└─────────────────────────────────────────────────────────────┘
```

**Status indicators:**
- 🟢 Green = ONLINE (heartbeat within 2 min)
- 🔴 Red = ERROR (machine reported error)
- 🔵 Blue = OFFLINE (no heartbeat)
- 🟣 Purple = MAINTENANCE or alert (owner not responding)

**Real-time updates:** Machine status changes via WebSocket update the table without page refresh.

**Filters:**
- Status (online/offline/error/all)
- Venue
- City/State/Country
- Search by machine name or venue name

### Machine Detail Page (`/machines/:id`)

Shows:
- Current status with last heartbeat timestamp
- Current queue (live, via WebSocket)
- Now playing song
- Machine info (device type, app version, IP address)
- Alert history (paginated, filterable by resolved/unresolved)
- Quick actions: restart (send WebSocket command), set maintenance mode

### Revenue Page (`/revenue`) — Password-Gated

**On entry:** Show password modal. Admin/bar_owner must re-enter their password to access billing data. Session lasts 15 minutes before re-prompting.

```
┌─────────────────────────────────────────────────────────────┐
│  Revenue                         Period: [Feb 2026 ▼]       │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐           │
│  │  R$15.000   │ │  R$7.500    │ │  R$4.500    │           │
│  │  Total      │ │  Bar Share  │ │  Platform   │           │
│  └─────────────┘ └─────────────┘ └─────────────┘           │
│                                                             │
│  [Line chart: daily revenue for selected month]             │
│                                                             │
│  Revenue by Venue (ADMIN only)                              │
│  ┌──────────────────┬───────────┬──────────┬──────────────┐│
│  │ Venue            │ Revenue   │ Songs    │ Commission   ││
│  ├──────────────────┼───────────┼──────────┼──────────────┤│
│  │ Bar do Zé - SP   │ R$5.200  │ 2,600    │ R$2.600      ││
│  │ Boteco Sul - POA │ R$3.800  │ 1,900    │ R$1.900      ││
│  └──────────────────┴───────────┴──────────┴──────────────┘│
│                                                             │
│  [Export CSV] [Export PDF]                                   │
└─────────────────────────────────────────────────────────────┘
```

**Features:**
- Filter by date range (day, week, month, custom)
- Filter by venue (ADMIN sees all, BAR_OWNER sees own)
- Revenue breakdown: total, bar owner share, platform share, affiliate share
- Charts: daily revenue trend (use `recharts` or `chart.js`)
- Table: per-venue breakdown with song count and commission totals
- Export to CSV

### Venue Detail Page (`/venues/:id`)

**Pricing section:**
```
Song Pricing
├── Base price per song:    R$ [2.00] ← editable
├── Skip queue price:       R$ [5.00] ← editable
└── [Save Changes]

Commission Split (ADMIN only)
├── Platform share:   [30]%
├── Bar owner share:  [50]%
├── Affiliate share:  [20]%
└── [Save Changes]
```

### Alerts Page (`/alerts`)

```
┌─────────────────────────────────────────────────────────────┐
│  Alerts                    [Unresolved: 3] [All] [Resolved] │
├─────────────────────────────────────────────────────────────┤
│  ┌─────┬──────────────────┬────────────┬────────┬─────────┐│
│  │ 🔴  │ Machine #3       │ OFFLINE    │ 2h ago │[Resolve]││
│  │     │ Bar do Zé - SP   │            │        │         ││
│  ├─────┼──────────────────┼────────────┼────────┼─────────┤│
│  │ 🔴  │ Machine #7       │ PAYMENT_ERR│ 5h ago │[Resolve]││
│  │     │ Club Norte - RJ  │            │        │         ││
│  └─────┴──────────────────┴────────────┴────────┴─────────┘│
└─────────────────────────────────────────────────────────────┘
```

- Real-time: new alerts appear instantly via WebSocket
- Click "Resolve" → marks alert as resolved with timestamp
- Filter by type, venue, resolved status
- Alert detail shows full error message and machine info

### Users Page (`/users`) — ADMIN Only

- List all users (paginated, filterable by role)
- Create new staff: EMPLOYEE, BAR_OWNER users
- When creating BAR_OWNER: also create/assign venue
- Activate/deactivate users

## WebSocket Integration

```typescript
// Admin dashboard WebSocket events to listen for:
socket.on('machine:status', ({ machineId, status }) => {
  // Update machine status in table without full refresh
});

socket.on('machine:alert', ({ alert }) => {
  // Show notification toast
  // Add to alerts list
  // Update alert counter in header
});

// If admin is watching a specific machine:
socket.on('queue:updated', ({ queue }) => {
  // Update queue display on machine detail page
});
```

## Notification Badge

Header shows alert count badge:
- Fetched on load: `GET /api/machines/alerts?isResolved=false&count=true`
- Updated in real-time via `machine:alert` WebSocket events
- Clicking badge navigates to `/alerts`

## Charts

Use `recharts` (lightweight, React-native):
- **Revenue line chart**: daily revenue over selected period
- **Machine status pie chart**: online vs offline vs error
- **Top songs bar chart**: most played songs

## Layout

```
┌──────────┬──────────────────────────────────────┐
│          │                                      │
│  Sidebar │  Main Content Area                   │
│          │                                      │
│  🏠 Home │                                      │
│  🖥 Mach │                                      │
│  🏢 Venue│                                      │
│  💰 Rev  │                                      │
│  🔔 Alert│                                      │
│  👥 Users│                                      │
│  🤝 Affil│                                      │
│  ⚙ Sett │                                      │
│          │                                      │
│          │                                      │
└──────────┴──────────────────────────────────────┘
```

- Collapsible sidebar on mobile (hamburger menu)
- Sidebar items show/hide based on user role
- Responsive: sidebar becomes bottom nav on small screens

## UI/UX Requirements

- **Light theme** (professional/admin feel) with option for dark mode toggle
- Clean, data-dense layouts — prioritize information visibility
- Tables should be sortable and filterable
- All data views should have loading skeletons
- Use **Tailwind CSS** — same as customer PWA for consistency
- Date formatting: Brazilian format (dd/mm/yyyy)
- Currency formatting: Brazilian format (R$ 1.000,00)

## Acceptance Criteria
- [ ] Admin can log in and see the overview dashboard
- [ ] Machine list shows real-time status with color indicators
- [ ] Machine detail shows current queue, alerts, and machine info
- [ ] Revenue page requires password re-entry to access
- [ ] Revenue charts display correctly with date filters
- [ ] Bar owner can only see their own venue data
- [ ] Employee can see machines but not revenue
- [ ] Alerts appear in real-time and can be resolved
- [ ] Song pricing can be updated per venue
- [ ] Commission rates can be updated by admin
- [ ] User management (create/activate/deactivate) works
- [ ] Dashboard is responsive (works on mobile and desktop)
- [ ] Export revenue to CSV works

## Do NOT
- Do not implement WhatsApp alerting (post-MVP)
- Do not implement geographic map view of machines (post-MVP)
- Do not implement push notifications (post-MVP)
- Do not build a separate mobile app — the dashboard is a responsive web app
- Do not implement real-time video feed from machines
