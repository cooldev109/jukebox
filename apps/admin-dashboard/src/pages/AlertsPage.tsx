import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../services/api.js';
import { useStore } from '../store/useStore.js';
import { getAdminSocket } from '../services/socket.js';
import toast from 'react-hot-toast';
import type { MachineAlert } from '@jukebox/shared';
import { WifiOff, Volume2, CreditCard, HardDrive, AlertTriangle } from 'lucide-react';

const ALERT_TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  OFFLINE: WifiOff,
  AUDIO_FAILURE: Volume2,
  PAYMENT_ERROR: CreditCard,
  STORAGE_LOW: HardDrive,
  APP_CRASH: AlertTriangle,
};

interface AlertWithMachine extends MachineAlert {
  machine?: { name: string; venue?: { name: string } };
}

export default function AlertsPage() {
  const { t, i18n } = useTranslation();

  const ALERT_TYPE_LABELS: Record<string, string> = {
    OFFLINE: t('alertType.offline'),
    AUDIO_FAILURE: t('alertType.audioFailure'),
    PAYMENT_ERROR: t('alertType.paymentError'),
    STORAGE_LOW: t('alertType.storageLow'),
    APP_CRASH: t('alertType.appCrash'),
  };

  const [alerts, setAlerts] = useState<AlertWithMachine[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterResolved, setFilterResolved] = useState<string>('false');

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch machines first, then get alerts for each
      const { data: machinesData } = await api.get('/machines', { params: { perPage: '200' } });
      const machines = machinesData.data || [];

      const allAlerts: AlertWithMachine[] = [];

      for (const machine of machines) {
        try {
          const params: Record<string, string> = { perPage: '50' };
          if (filterResolved !== '') {
            params.resolved = filterResolved;
          }
          const { data: alertsData } = await api.get(`/machines/${machine.id}/alerts`, { params });
          const machineAlerts = (alertsData.data || []).map((a: MachineAlert) => ({
            ...a,
            machine: { name: machine.name, venue: machine.venue },
          }));
          allAlerts.push(...machineAlerts);
        } catch {
          // Skip machines where alerts fetch fails
        }
      }

      // Sort by creation date, newest first
      allAlerts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setAlerts(allAlerts);

      // Update alert count in store
      const unresolvedCount = allAlerts.filter((a) => !a.isResolved).length;
      useStore.getState().setAlertCount(unresolvedCount);
    } catch {
      toast.error(t('alerts.loadError'));
    } finally {
      setLoading(false);
    }
  }, [filterResolved]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // Listen for real-time alerts via WebSocket
  useEffect(() => {
    const socket = getAdminSocket();
    if (!socket) return;

    function handleNewAlert(data: any) {
      const newAlert: AlertWithMachine = {
        ...data,
        machine: data.machine || { name: t('alerts.machine') },
      };
      setAlerts((prev) => [newAlert, ...prev]);

      // Update unresolved count
      setAlerts((prev) => {
        const unresolvedCount = prev.filter((a) => !a.isResolved).length;
        useStore.getState().setAlertCount(unresolvedCount);
        return prev;
      });
    }

    socket.on('machine:alert', handleNewAlert);

    return () => {
      socket.off('machine:alert', handleNewAlert);
    };
  }, []);

  async function handleResolve(alertId: string) {
    try {
      await api.patch(`/machines/alerts/${alertId}/resolve`);
      setAlerts((prev) => {
        const updated = prev.map((a) =>
          a.id === alertId ? { ...a, isResolved: true, resolvedAt: new Date().toISOString() } : a,
        );

        // If filtering unresolved, remove it from view
        const filtered = filterResolved === 'false'
          ? updated.filter((a) => !a.isResolved)
          : updated;

        const unresolvedCount = updated.filter((a) => !a.isResolved).length;
        useStore.getState().setAlertCount(unresolvedCount);

        return filtered;
      });
      toast.success(t('alerts.resolveSuccess'));
    } catch {
      toast.error(t('alerts.resolveError'));
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">{t('alerts.title')}</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAlerts}
            className="text-sm text-primary-light hover:underline"
          >
            {t('common.refresh')}
          </button>
          <select
            value={filterResolved}
            onChange={(e) => setFilterResolved(e.target.value)}
            className="input-admin"
          >
            <option value="false">{t('alerts.unresolved')}</option>
            <option value="true">{t('alerts.resolved')}</option>
            <option value="">{t('alerts.all')}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="glass-card p-4 h-16" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4" style={{ boxShadow: '0 0 25px -5px rgba(16,185,129,0.2)' }}>
            <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          </div>
          <p className="text-gray-400">{t('alerts.emptyState')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const IconComponent = ALERT_TYPE_ICONS[alert.type] || AlertTriangle;
            return (
              <div
                key={alert.id}
                className={`glass-card p-4 flex items-center gap-4 transition-colors ${
                  !alert.isResolved ? 'border-l-4 border-l-red-500 shadow-[0_0_15px_-5px_rgba(239,68,68,0.2)]' : ''
                }`}
              >
                <div className={`flex-shrink-0 ${alert.isResolved ? 'text-green-400' : 'text-red-400'}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-white">
                      {ALERT_TYPE_LABELS[alert.type] || alert.type}
                    </p>
                    {alert.machine?.name && (
                      <span className="text-xs bg-white/10 text-gray-300 px-2 py-0.5 rounded-full">
                        {alert.machine.name}
                      </span>
                    )}
                    {alert.machine?.venue?.name && (
                      <span className="text-xs text-gray-400">
                        {alert.machine.venue.name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{alert.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(alert.createdAt).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                    {alert.isResolved && alert.resolvedAt && (
                      <span className="ml-2 text-green-400">
                        {t('alerts.resolvedAt')} {new Date(alert.resolvedAt).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                      </span>
                    )}
                  </p>
                </div>
                {!alert.isResolved && (
                  <button
                    onClick={() => handleResolve(alert.id)}
                    className="text-sm bg-primary/10 text-primary-light hover:bg-primary/20 px-3 py-1 rounded-lg transition-colors flex-shrink-0"
                  >
                    {t('alerts.resolve')}
                  </button>
                )}
                {alert.isResolved && (
                  <span className="text-xs text-green-400 flex-shrink-0 font-medium">{t('alerts.resolvedLabel')}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
