// Server → Client events
export const WS_EVENTS = {
  // Queue events
  QUEUE_UPDATED: 'queue:updated',
  QUEUE_SONG_ADDED: 'queue:song-added',
  QUEUE_SONG_PLAYING: 'queue:song-playing',
  QUEUE_SONG_FINISHED: 'queue:song-finished',
  QUEUE_SONG_SKIPPED: 'queue:song-skipped',

  // Player commands (server → player)
  PLAYER_PLAY_NEXT: 'player:play-next',
  PLAYER_QUEUE_EMPTY: 'player:queue-empty',

  // Player events (player → server)
  PLAYER_SONG_STARTED: 'player:song-started',
  PLAYER_SONG_FINISHED: 'player:song-finished',
  PLAYER_ERROR: 'player:error',
  PLAYER_STATUS: 'player:status',
  PLAYER_REQUEST_QUEUE: 'player:request-queue',

  // Wallet events
  WALLET_UPDATED: 'wallet:updated',
  PAYMENT_CONFIRMED: 'payment:confirmed',
  PAYMENT_FAILED: 'payment:failed',

  // Machine events
  MACHINE_STATUS: 'machine:status',
  MACHINE_ALERT: 'machine:alert',

  // Affiliate events
  AFFILIATE_EARNING: 'affiliate:earning',

  // Room management
  JOIN_MACHINE: 'join:machine',
  LEAVE_MACHINE: 'leave:machine',
  JOIN_VENUE: 'join:venue',
} as const;
