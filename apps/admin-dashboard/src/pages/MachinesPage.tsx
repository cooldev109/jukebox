import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Cpu, Filter, Search } from 'lucide-react';
import api from '../services/api.js';
import { useStore } from '../store/useStore.js';
import type { Machine } from '@jukebox/shared';

const STATUS_COLORS: Record<string, string> = {
  ONLINE: 'bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.5)]',
  OFFLINE: 'bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.5)]',
  ERROR: 'bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.5)] animate-pulse',
  MAINTENANCE: 'bg-purple-500 shadow-[0_0_6px_rgba(168,85,247,0.5)]',
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  ONLINE: 'bg-green-500/20 text-green-400',
  OFFLINE: 'bg-blue-500/20 text-blue-400',
  ERROR: 'bg-red-500/20 text-red-400',
  MAINTENANCE: 'bg-purple-500/20 text-purple-400',
};

export default function MachinesPage() {
  const { t, i18n } = useTranslation();
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const navigate = useNavigate();

  const STATUS_LABELS: Record<string, string> = {
    ONLINE: t('status.online'),
    OFFLINE: t('status.offline'),
    ERROR: t('status.error'),
    MAINTENANCE: t('status.maintenance'),
  };

  // Subscribe to real-time machine updates from the store
  const storeMachines = useStore((s) => s.machines);

  useEffect(() => {
    async function fetchMachines() {
      try {
        const params: Record<string, string> = { perPage: '200' };
        if (filter) params.status = filter;
        const { data } = await api.get('/machines', { params });
        const machineList = data.data || [];
        setMachines(machineList);

        // Also update store for real-time tracking
        if (!filter) {
          useStore.getState().setMachines(machineList);
        }
      } catch {
        // handled by interceptor
      } finally {
        setLoading(false);
      }
    }
    fetchMachines();
  }, [filter]);

  // Apply real-time status updates from WebSocket
  useEffect(() => {
    if (storeMachines.length > 0 && !filter) {
      setMachines(storeMachines);
    } else if (filter && storeMachines.length > 0) {
      // Re-apply filter on real-time updates
      setMachines((prev) =>
        prev.map((m) => {
          const updated = storeMachines.find((sm) => sm.id === m.id);
          return updated ? { ...m, status: updated.status } : m;
        }),
      );
    }
  }, [storeMachines, filter]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Cpu className="w-6 h-6 text-violet-400" />
          <h1 className="text-2xl font-bold text-white">{t('machines.title')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={filter}
            onChange={(e) => { setFilter(e.target.value); setLoading(true); }}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-gray-300 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all duration-300"
          >
            <option value="">{t('machines.filterAll')}</option>
            <option value="ONLINE">{t('status.online')}</option>
            <option value="OFFLINE">{t('status.offline')}</option>
            <option value="ERROR">{t('status.error')}</option>
            <option value="MAINTENANCE">{t('status.maintenance')}</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-2xl border border-white/10 p-4 animate-pulse h-16" />
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('machines.colStatus')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('machines.colMachine')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('machines.colVenue')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('machines.colType')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('machines.colLastHeartbeat')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {machines.map((machine) => (
                <tr
                  key={machine.id}
                  className="hover:bg-white/5 cursor-pointer transition-all duration-200 hover:border-l-2 hover:border-l-violet-500"
                  onClick={() => navigate(`/machines/${machine.id}`)}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full ${STATUS_COLORS[machine.status] || 'bg-gray-500'}`}
                      />
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_BADGE_COLORS[machine.status] || 'bg-gray-500/20 text-gray-400'}`}>
                        {STATUS_LABELS[machine.status] || machine.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-white">{machine.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-400">{machine.venue?.name ?? '-'}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{machine.deviceType}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {machine.lastHeartbeat
                      ? new Date(machine.lastHeartbeat).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')
                      : t('common.never')}
                  </td>
                </tr>
              ))}
              {machines.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-500">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="w-8 h-8 text-gray-600" />
                      <span>{t('machines.emptyState')}</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
