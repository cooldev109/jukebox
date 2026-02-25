import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Lock, TrendingUp, DollarSign, Building2, CreditCard } from 'lucide-react';
import api from '../services/api.js';
import { useStore } from '../store/useStore.js';
import { formatBRL, UserRole } from '@jukebox/shared';
import toast from 'react-hot-toast';

interface RevenueStats {
  totalRevenue: number;
  barOwnerShare: number;
  platformShare: number;
  totalTransactions: number;
  dailyRevenue?: { date: string; revenue: number; barShare: number; platformShare: number }[];
}

export default function RevenuePage() {
  const { t, i18n } = useTranslation();
  const user = useStore((s) => s.user);
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [stats, setStats] = useState<RevenueStats>({
    totalRevenue: 0,
    barOwnerShare: 0,
    platformShare: 0,
    totalTransactions: 0,
    dailyRevenue: [],
  });
  const [loading, setLoading] = useState(false);

  // Password gate: require re-entering password to view revenue
  async function handleVerifyPassword() {
    if (!password.trim()) return;
    setVerifying(true);
    try {
      await api.post('/auth/login', {
        email: user?.email,
        password,
      });
      setPasswordVerified(true);
      toast.success(t('revenue.accessSuccess'));
    } catch {
      toast.error(t('revenue.wrongPassword'));
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    if (!passwordVerified) return;

    async function fetchRevenue() {
      setLoading(true);
      try {
        if (user?.role === UserRole.ADMIN) {
          // Aggregate stats from all venues
          const { data: venuesData } = await api.get('/venues', { params: { perPage: '100' } });
          const venues = venuesData.data || [];

          let totalRevenue = 0;
          let barOwnerShare = 0;
          let platformShare = 0;
          let totalTransactions = 0;
          const dailyMap: Record<string, { revenue: number; barShare: number; platformShare: number }> = {};

          for (const venue of venues) {
            try {
              const { data: statsData } = await api.get(`/venues/${venue.id}/stats`);
              const s = statsData.data;
              if (s) {
                totalRevenue += s.totalRevenue || 0;
                barOwnerShare += s.barOwnerShare || 0;
                platformShare += s.platformShare || 0;
                totalTransactions += s.totalTransactions || 0;

                if (s.dailyRevenue && Array.isArray(s.dailyRevenue)) {
                  for (const day of s.dailyRevenue) {
                    if (!dailyMap[day.date]) {
                      dailyMap[day.date] = { revenue: 0, barShare: 0, platformShare: 0 };
                    }
                    dailyMap[day.date].revenue += day.revenue || 0;
                    dailyMap[day.date].barShare += day.barShare || 0;
                    dailyMap[day.date].platformShare += day.platformShare || 0;
                  }
                }
              }
            } catch {
              // Skip venues with no stats
            }
          }

          const dailyRevenue = Object.entries(dailyMap)
            .map(([date, data]) => ({ date, ...data }))
            .sort((a, b) => a.date.localeCompare(b.date));

          setStats({ totalRevenue, barOwnerShare, platformShare, totalTransactions, dailyRevenue });
        } else if (user?.role === UserRole.BAR_OWNER) {
          // Fetch stats for bar owner's venues
          try {
            const { data: venuesData } = await api.get('/venues', { params: { perPage: '50' } });
            const venues = venuesData.data || [];

            let totalRevenue = 0;
            let barOwnerShare = 0;
            let platformShare = 0;
            let totalTransactions = 0;
            const dailyArr: { date: string; revenue: number; barShare: number; platformShare: number }[] = [];

            for (const venue of venues) {
              try {
                const { data: statsData } = await api.get(`/venues/${venue.id}/stats`);
                const s = statsData.data;
                if (s) {
                  totalRevenue += s.totalRevenue || 0;
                  barOwnerShare += s.barOwnerShare || 0;
                  platformShare += s.platformShare || 0;
                  totalTransactions += s.totalTransactions || 0;

                  if (s.dailyRevenue && Array.isArray(s.dailyRevenue)) {
                    dailyArr.push(...s.dailyRevenue);
                  }
                }
              } catch {
                // Skip
              }
            }

            setStats({ totalRevenue, barOwnerShare, platformShare, totalTransactions, dailyRevenue: dailyArr });
          } catch {
            toast.error(t('revenue.loadError'));
          }
        }
      } catch {
        toast.error(t('revenue.loadError'));
      } finally {
        setLoading(false);
      }
    }

    fetchRevenue();
  }, [passwordVerified, user?.role]);

  // Password gate UI
  if (!passwordVerified) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-white mb-6">{t('revenue.title')}</h1>
        <div className="max-w-md mx-auto mt-12">
          <div className="glass-card p-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-white">{t('revenue.accessRestricted')}</h3>
              <p className="text-sm text-gray-400 mt-1">
                {t('revenue.passwordGateDesc')}
              </p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">{t('auth.password')}</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerifyPassword()}
                  className="input-admin"
                  placeholder="******"
                />
              </div>
              <button
                onClick={handleVerifyPassword}
                disabled={verifying || !password.trim()}
                className="btn-admin w-full"
              >
                {verifying ? t('revenue.verifying') : t('revenue.accessSubmit')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-primary/10">
          <TrendingUp className="w-6 h-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-white">{t('revenue.title')}</h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="glass-card p-4 animate-pulse h-20" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Revenue stat cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="glass-card p-4 border-l-4 border-l-primary">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="w-4 h-4 text-primary" />
                <p className="text-sm text-gray-400">{t('revenue.totalRevenue')}</p>
              </div>
              <p className="text-2xl font-bold text-white">{formatBRL(stats.totalRevenue, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}</p>
            </div>
            <div className="glass-card p-4 border-l-4 border-l-green-500">
              <div className="flex items-center gap-2 mb-1">
                <Building2 className="w-4 h-4 text-green-400" />
                <p className="text-sm text-gray-400">{t('revenue.barShare')}</p>
              </div>
              <p className="text-2xl font-bold text-green-400">{formatBRL(stats.barOwnerShare, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}</p>
            </div>
            <div className="glass-card p-4 border-l-4 border-l-violet-500">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-primary" />
                <p className="text-sm text-gray-400">{t('revenue.platformShare')}</p>
              </div>
              <p className="text-2xl font-bold text-primary">{formatBRL(stats.platformShare, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}</p>
            </div>
            <div className="glass-card p-4 border-l-4 border-l-blue-500">
              <div className="flex items-center gap-2 mb-1">
                <CreditCard className="w-4 h-4 text-blue-400" />
                <p className="text-sm text-gray-400">{t('revenue.totalTransactions')}</p>
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalTransactions}</p>
            </div>
          </div>

          {/* Daily Revenue Chart */}
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">{t('revenue.dailyRevenue')}</h3>
            <div className="h-72">
              {stats.dailyRevenue && stats.dailyRevenue.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.dailyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: '#9ca3af', fontSize: 12 }}
                      tickFormatter={(val) => {
                        try {
                          return new Date(val).toLocaleDateString(i18n.language === 'pt' ? 'pt-BR' : 'en-US', { day: '2-digit', month: '2-digit' });
                        } catch {
                          return val;
                        }
                      }}
                    />
                    <YAxis
                      tick={{ fill: '#9ca3af', fontSize: 12 }}
                      tickFormatter={(val) => formatBRL(val, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(26,26,46,0.95)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        color: '#f1f5f9',
                      }}
                      formatter={(value: number) => formatBRL(value, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                      labelFormatter={(label) => {
                        try {
                          return new Date(label).toLocaleDateString(i18n.language === 'pt' ? 'pt-BR' : 'en-US');
                        } catch {
                          return label;
                        }
                      }}
                    />
                    <Legend wrapperStyle={{ color: '#9ca3af' }} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name={t('revenue.chartRevenue')}
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="barShare"
                      name={t('revenue.chartBarShare')}
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="platformShare"
                      name={t('revenue.chartPlatform')}
                      stroke="#6366f1"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400">
                  {t('revenue.noData')}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
