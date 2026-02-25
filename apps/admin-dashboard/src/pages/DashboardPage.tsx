import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Monitor, Wifi, WifiOff, AlertTriangle, Wrench, DollarSign, Activity, BarChart3 } from 'lucide-react';
import api from '../services/api.js';
import { useStore } from '../store/useStore.js';
import { formatBRL, UserRole } from '@jukebox/shared';
import type { Machine } from '@jukebox/shared';

interface Stats {
  machinesOnline: number;
  machinesOffline: number;
  machinesError: number;
  machinesMaintenance: number;
  todayRevenue: number;
  totalMachines: number;
}

interface BarChartData {
  name: string;
  value: number;
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const user = useStore((s) => s.user);
  const socketConnected = useStore((s) => s.socketConnected);
  const [stats, setStats] = useState<Stats>({
    machinesOnline: 0,
    machinesOffline: 0,
    machinesError: 0,
    machinesMaintenance: 0,
    todayRevenue: 0,
    totalMachines: 0,
  });
  const [chartData, setChartData] = useState<BarChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        // Fetch all machines to count by status
        const { data: machinesData } = await api.get('/machines', { params: { perPage: '200' } });
        const machines: Machine[] = machinesData.data || [];

        const online = machines.filter((m) => m.status === 'ONLINE').length;
        const offline = machines.filter((m) => m.status === 'OFFLINE').length;
        const error = machines.filter((m) => m.status === 'ERROR').length;
        const maintenance = machines.filter((m) => m.status === 'MAINTENANCE').length;

        // Store machines in global state for real-time updates
        useStore.getState().setMachines(machines);

        let todayRevenue = 0;

        // Try to fetch venue stats if user is BAR_OWNER or ADMIN
        if (user?.role === UserRole.BAR_OWNER || user?.role === UserRole.ADMIN) {
          try {
            // For BAR_OWNER, fetch their venue stats. For ADMIN, try to aggregate.
            const { data: venuesData } = await api.get('/venues', { params: { perPage: '100' } });
            const venues = venuesData.data || [];

            for (const venue of venues.slice(0, 10)) {
              try {
                const { data: statsData } = await api.get(`/venues/${venue.id}/stats`);
                if (statsData.data?.totalRevenue) {
                  todayRevenue += statsData.data.totalRevenue;
                }
              } catch {
                // Stats may not be available for all venues
              }
            }
          } catch {
            // Venues endpoint may not be accessible
          }
        }

        setStats({
          machinesOnline: online,
          machinesOffline: offline,
          machinesError: error,
          machinesMaintenance: maintenance,
          todayRevenue,
          totalMachines: machines.length,
        });

        // Create chart data for machine status distribution
        setChartData([
          { name: 'online', value: online },
          { name: 'offline', value: offline },
          { name: 'error', value: error },
          { name: 'maintenance', value: maintenance },
        ]);
      } catch {
        // Error fetching stats
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [user?.role]);

  if (loading) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-white mb-6">{t('dashboard.title')}</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/5 rounded-2xl border border-white/10 p-4 animate-pulse h-20" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">{t('dashboard.title')}</h1>
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-red-500'}`}
          />
          <span className="text-xs text-gray-400">
            {socketConnected ? t('dashboard.realtimeActive') : t('dashboard.disconnected')}
          </span>
        </div>
      </div>

      {/* Stats cards */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
        initial="hidden"
        animate="visible"
        variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
      >
        <motion.div className="glass-card p-4 border-l-4 border-l-violet-500" variants={{ hidden: { opacity: 0, y: 15, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1 } }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-violet-500/20" style={{ boxShadow: '0 0 15px -3px rgba(139,92,246,0.3)' }}>
              <Monitor className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">{t('dashboard.totalMachines')}</p>
              <p className="text-2xl font-bold text-white">{stats.totalMachines}</p>
            </div>
          </div>
        </motion.div>
        <motion.div className="glass-card p-4 border-l-4 border-l-emerald-500" variants={{ hidden: { opacity: 0, y: 15, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1 } }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20" style={{ boxShadow: '0 0 15px -3px rgba(16,185,129,0.3)' }}>
              <Wifi className="w-4 h-4 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">{t('dashboard.online')}</p>
              <p className="text-2xl font-bold text-green-400">{stats.machinesOnline}</p>
            </div>
          </div>
        </motion.div>
        <motion.div className="glass-card p-4 border-l-4 border-l-blue-500" variants={{ hidden: { opacity: 0, y: 15, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1 } }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20" style={{ boxShadow: '0 0 15px -3px rgba(59,130,246,0.3)' }}>
              <WifiOff className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">{t('dashboard.offline')}</p>
              <p className="text-2xl font-bold text-blue-400">{stats.machinesOffline}</p>
            </div>
          </div>
        </motion.div>
        <motion.div className="glass-card p-4 border-l-4 border-l-red-500" variants={{ hidden: { opacity: 0, y: 15, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1 } }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/20" style={{ boxShadow: '0 0 15px -3px rgba(239,68,68,0.3)' }}>
              <AlertTriangle className="w-4 h-4 text-red-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">{t('dashboard.withError')}</p>
              <p className="text-2xl font-bold text-red-400">{stats.machinesError}</p>
            </div>
          </div>
        </motion.div>
        <motion.div className="glass-card p-4 border-l-4 border-l-emerald-400" variants={{ hidden: { opacity: 0, y: 15, scale: 0.97 }, visible: { opacity: 1, y: 0, scale: 1 } }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20" style={{ boxShadow: '0 0 15px -3px rgba(16,185,129,0.3)' }}>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">{t('dashboard.revenue')}</p>
              <p className="text-2xl font-bold text-white">{formatBRL(stats.todayRevenue, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}</p>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Charts */}
      <motion.div className="grid grid-cols-1 lg:grid-cols-2 gap-6" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.4 }}>
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">{t('dashboard.machineStatus')}</h3>
          </div>
          <div className="h-64">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" tickFormatter={(key) => t(`status.${key}`)} tick={{ fill: '#9ca3af' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#9ca3af' }} axisLine={{ stroke: 'rgba(255,255,255,0.1)' }} />
                  <Tooltip
                    labelFormatter={(key) => t(`status.${key}`)}
                    contentStyle={{
                      backgroundColor: 'rgba(26, 26, 46, 0.95)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      backdropFilter: 'blur(12px)',
                      color: '#e2e8f0',
                    }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                {t('common.noData')}
              </div>
            )}
          </div>
        </div>
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-violet-400" />
            <h3 className="text-lg font-semibold text-white">{t('dashboard.summary')}</h3>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <span className="text-sm text-gray-400">{t('dashboard.activeMachines')}</span>
              <span className="text-sm font-semibold text-white">
                {stats.machinesOnline}/{stats.totalMachines}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <span className="text-sm text-gray-400">{t('dashboard.availabilityRate')}</span>
              <span className="text-sm font-semibold text-white">
                {stats.totalMachines > 0
                  ? Math.round((stats.machinesOnline / stats.totalMachines) * 100)
                  : 0}
                %
              </span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-white/5">
              <span className="text-sm text-gray-400">{t('dashboard.machinesWithError')}</span>
              <span className="text-sm font-semibold text-red-400">{stats.machinesError}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-gray-400">{t('dashboard.inMaintenance')}</span>
              <span className="text-sm font-semibold text-violet-400">{stats.machinesMaintenance}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
