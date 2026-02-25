import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserWithWallet, Machine, MachineAlert } from '@jukebox/shared';

interface AdminStore {
  // Auth
  user: UserWithWallet | null;
  accessToken: string | null;
  setAuth: (user: UserWithWallet, token: string) => void;
  clearAuth: () => void;

  // Machines
  machines: Machine[];
  setMachines: (machines: Machine[]) => void;
  updateMachineStatus: (machineId: string, status: string) => void;

  // Alerts
  alerts: MachineAlert[];
  alertCount: number;
  setAlerts: (alerts: MachineAlert[]) => void;
  addAlert: (alert: MachineAlert) => void;
  removeAlert: (alertId: string) => void;
  setAlertCount: (count: number) => void;

  // Socket
  socketConnected: boolean;
  setSocketConnected: (connected: boolean) => void;

  // Language
  language: 'pt' | 'en';
  setLanguage: (lang: 'pt' | 'en') => void;
}

export const useStore = create<AdminStore>()(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      accessToken: null,
      setAuth: (user, accessToken) => set({ user, accessToken }),
      clearAuth: () => set({ user: null, accessToken: null, machines: [], alerts: [], alertCount: 0, socketConnected: false }),

      // Machines
      machines: [],
      setMachines: (machines) => set({ machines }),
      updateMachineStatus: (machineId, status) => {
        const machines = get().machines.map((m) =>
          m.id === machineId ? { ...m, status: status as Machine['status'] } : m,
        );
        set({ machines });
      },

      // Alerts
      alerts: [],
      alertCount: 0,
      setAlerts: (alerts) => set({ alerts }),
      addAlert: (alert) => {
        const current = get().alerts;
        set({ alerts: [alert, ...current], alertCount: get().alertCount + 1 });
      },
      removeAlert: (alertId) => {
        const alerts = get().alerts.filter((a) => a.id !== alertId);
        const unresolvedCount = alerts.filter((a) => !a.isResolved).length;
        set({ alerts, alertCount: unresolvedCount });
      },
      setAlertCount: (count) => set({ alertCount: count }),

      // Socket
      socketConnected: false,
      setSocketConnected: (connected) => set({ socketConnected: connected }),

      // Language
      language: 'pt',
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'jukebox-admin-store',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        language: state.language,
      }),
    },
  ),
);
