import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Info, ListMusic, AlertTriangle, Music, CheckCircle, Clock } from 'lucide-react';
import api from '../services/api.js';
import { getAdminSocket } from '../services/socket.js';
import { WS_EVENTS } from '@jukebox/shared';
import type { Machine, MachineAlert } from '@jukebox/shared';
import toast from 'react-hot-toast';

const STATUS_COLORS: Record<string, string> = {
  ONLINE: 'bg-green-500',
  OFFLINE: 'bg-blue-500',
  ERROR: 'bg-red-500',
  MAINTENANCE: 'bg-purple-500',
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  ONLINE: 'bg-green-500/20 text-green-400',
  OFFLINE: 'bg-blue-500/20 text-blue-400',
  ERROR: 'bg-red-500/20 text-red-400',
  MAINTENANCE: 'bg-purple-500/20 text-purple-400',
};

interface QueueItem {
  id: string;
  songTitle?: string;
  songArtist?: string;
  position: number;
  status: string;
  song?: { title: string; artist: string };
}

export default function MachineDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const STATUS_LABELS: Record<string, string> = {
    ONLINE: t('status.online'),
    OFFLINE: t('status.offline'),
    ERROR: t('status.error'),
    MAINTENANCE: t('status.maintenance'),
  };
  const ALERT_TYPE_LABELS: Record<string, string> = {
    OFFLINE: t('alertType.offline'),
    AUDIO_FAILURE: t('alertType.audioFailure'),
    PAYMENT_ERROR: t('alertType.paymentError'),
    STORAGE_LOW: t('alertType.storageLow'),
    APP_CRASH: t('alertType.appCrash'),
  };
  const [machine, setMachine] = useState<Machine | null>(null);
  const [alerts, setAlerts] = useState<MachineAlert[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertsLoading, setAlertsLoading] = useState(true);

  // Fetch machine details
  useEffect(() => {
    if (!id) return;

    async function fetchMachine() {
      try {
        const { data } = await api.get(`/machines/${id}`);
        setMachine(data.data);
      } catch {
        toast.error(t('machines.loadError'));
        navigate('/machines');
      } finally {
        setLoading(false);
      }
    }

    fetchMachine();
  }, [id, navigate]);

  // Fetch alerts for this machine
  useEffect(() => {
    if (!id) return;

    async function fetchAlerts() {
      try {
        const { data } = await api.get(`/machines/${id}/alerts`, {
          params: { perPage: '50' },
        });
        setAlerts(data.data || []);
      } catch {
        // Alerts may not be available
      } finally {
        setAlertsLoading(false);
      }
    }

    fetchAlerts();
  }, [id]);

  // Join machine room via WebSocket for live queue updates
  const handleQueueUpdate = useCallback((data: any) => {
    if (data.queue) {
      setQueue(data.queue);
    } else if (Array.isArray(data)) {
      setQueue(data);
    }
  }, []);

  useEffect(() => {
    if (!id) return;

    const socket = getAdminSocket();
    if (!socket) return;

    // Join machine room
    socket.emit(WS_EVENTS.JOIN_MACHINE, { machineId: id });

    // Listen for queue updates
    socket.on(WS_EVENTS.QUEUE_UPDATED, handleQueueUpdate);
    socket.on(WS_EVENTS.QUEUE_SONG_ADDED, handleQueueUpdate);

    // Listen for machine status changes specific to this machine
    socket.on(WS_EVENTS.MACHINE_STATUS, (data: { machineId: string; status: string }) => {
      if (data.machineId === id) {
        setMachine((prev) => (prev ? { ...prev, status: data.status as Machine['status'] } : prev));
      }
    });

    return () => {
      socket.emit(WS_EVENTS.LEAVE_MACHINE, { machineId: id });
      socket.off(WS_EVENTS.QUEUE_UPDATED, handleQueueUpdate);
      socket.off(WS_EVENTS.QUEUE_SONG_ADDED, handleQueueUpdate);
    };
  }, [id, handleQueueUpdate]);

  async function handleResolveAlert(alertId: string) {
    try {
      await api.patch(`/machines/alerts/${alertId}/resolve`);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, isResolved: true, resolvedAt: new Date().toISOString() } : a)),
      );
      toast.success(t('alerts.resolveSuccess'));
    } catch {
      toast.error(t('alerts.resolveError'));
    }
  }

  if (loading) {
    return (
      <div>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-white/5 rounded-xl w-64" />
          <div className="h-40 bg-white/5 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!machine) {
    return (
      <div className="text-center py-12 text-gray-500">{t('machines.notFound')}</div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/machines')}
          className="text-gray-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/5"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-white">{machine.name}</h1>
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${STATUS_COLORS[machine.status] || 'bg-gray-500'}`} style={{ boxShadow: machine.status === 'ONLINE' ? '0 0 8px rgba(34,197,94,0.5)' : machine.status === 'ERROR' ? '0 0 8px rgba(239,68,68,0.5)' : undefined }} />
          <span className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${STATUS_BADGE_COLORS[machine.status] || 'bg-gray-500/20 text-gray-400'}`}>
            {STATUS_LABELS[machine.status] || machine.status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Machine Info */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">{t('machineDetail.info')}</h3>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-500">{t('common.id')}</p>
              <p className="text-sm font-mono text-gray-300">{machine.id}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('machineDetail.deviceType')}</p>
              <p className="text-sm text-gray-300">{machine.deviceType}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('machineDetail.venue')}</p>
              <p className="text-sm text-gray-300">{machine.venue?.name || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('machineDetail.ip')}</p>
              <p className="text-sm font-mono text-gray-300">{machine.ipAddress || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('machineDetail.appVersion')}</p>
              <p className="text-sm text-gray-300">{machine.appVersion || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('machineDetail.lastHeartbeat')}</p>
              <p className="text-sm text-gray-300">
                {machine.lastHeartbeat
                  ? new Date(machine.lastHeartbeat).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')
                  : t('common.never')}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('common.active')}</p>
              <p className="text-sm text-gray-300">{machine.isActive ? t('common.yes') : t('common.no')}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{t('common.createdAt')}</p>
              <p className="text-sm text-gray-300">
                {new Date(machine.createdAt).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
              </p>
            </div>
          </div>
        </div>

        {/* Queue */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <ListMusic className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">
              {t('machineDetail.currentQueue')}
              <span className="text-sm font-normal text-gray-500 ml-2">
                {t('machineDetail.realtime')}
              </span>
            </h3>
          </div>
          {queue.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8">
              <Music className="w-8 h-8 text-gray-600" />
              <p className="text-sm text-gray-500">{t('machineDetail.queueEmpty')}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {queue.map((item, index) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 p-3 rounded-xl ${
                    index === 0 ? 'bg-primary/10 border border-primary/20' : 'bg-white/5'
                  }`}
                >
                  <span className="text-xs font-bold text-gray-500 w-6 text-center">
                    {index === 0 ? '>' : index + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {item.song?.title || item.songTitle || t('machineDetail.unknownSong')}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {item.song?.artist || item.songArtist || ''}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    item.status === 'PLAYING'
                      ? 'bg-green-500/20 text-green-400'
                      : item.status === 'QUEUED'
                      ? 'bg-blue-500/20 text-blue-400'
                      : 'bg-white/10 text-gray-400'
                  }`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alerts */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">{t('alerts.title')}</h3>
          </div>
          {alertsLoading ? (
            <div className="animate-pulse space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-12 bg-white/5 rounded-xl" />
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8">
              <CheckCircle className="w-8 h-8 text-gray-600" />
              <p className="text-sm text-gray-500">{t('alerts.noAlerts')}</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-xl border ${
                    alert.isResolved
                      ? 'bg-white/5 border-white/5'
                      : 'bg-red-500/10 border-red-500/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white">
                        {ALERT_TYPE_LABELS[alert.type] || alert.type}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{alert.message}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3 text-gray-600" />
                        <p className="text-xs text-gray-600">
                          {new Date(alert.createdAt).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                        </p>
                      </div>
                    </div>
                    {!alert.isResolved && (
                      <button
                        onClick={() => handleResolveAlert(alert.id)}
                        className="text-xs text-primary hover:text-violet-300 transition-colors flex-shrink-0 px-2 py-1 rounded-lg hover:bg-white/5"
                      >
                        {t('alerts.resolve')}
                      </button>
                    )}
                    {alert.isResolved && (
                      <span className="text-xs text-green-400 flex-shrink-0 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        {t('alerts.resolvedLabel')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
