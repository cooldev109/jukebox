import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserWithWallet, QueueItem, Venue } from '@jukebox/shared';

interface JukeboxStore {
  // Auth
  user: UserWithWallet | null;
  accessToken: string | null;
  setAuth: (user: UserWithWallet, token: string) => void;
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
  setNowPlaying: (item: QueueItem | null) => void;

  // Affiliate
  affiliateCode: string | null;
  setAffiliateCode: (code: string | null) => void;

  // Language
  language: 'pt' | 'en';
  setLanguage: (lang: 'pt' | 'en') => void;
}

export const useStore = create<JukeboxStore>()(
  persist(
    (set) => ({
      // Auth
      user: null,
      accessToken: null,
      setAuth: (user, accessToken) =>
        set({ user, accessToken, walletBalance: user.wallet?.balance ?? 0 }),
      clearAuth: () =>
        set({ user: null, accessToken: null, walletBalance: 0 }),

      // Machine
      machineId: null,
      venue: null,
      setMachine: (machineId, venue) => set({ machineId, venue }),

      // Wallet
      walletBalance: 0,
      setWalletBalance: (balance) => set({ walletBalance: balance }),

      // Queue
      queue: [],
      nowPlaying: null,
      setQueue: (queue) => {
        const playing = queue.find((item) => item.status === 'PLAYING') ?? null;
        set({ queue, nowPlaying: playing });
      },
      setNowPlaying: (item) => set({ nowPlaying: item }),

      // Affiliate
      affiliateCode: null,
      setAffiliateCode: (code) => set({ affiliateCode: code }),

      // Language
      language: 'pt',
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'jukebox-store',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        machineId: state.machineId,
        venue: state.venue,
        walletBalance: state.walletBalance,
        affiliateCode: state.affiliateCode,
        language: state.language,
      }),
    },
  ),
);
