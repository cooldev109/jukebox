import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Info, DollarSign, Settings } from 'lucide-react';
import api from '../services/api.js';
import { useStore } from '../store/useStore.js';
import { UserRole, formatBRL } from '@jukebox/shared';
import type { Venue, CommissionConfig } from '@jukebox/shared';
import toast from 'react-hot-toast';

interface SongPricing {
  basePrice: number;
  skipQueuePrice: number;
}

export default function VenueDetailPage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useStore((s) => s.user);

  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);

  // Pricing state
  const [basePrice, setBasePrice] = useState<number>(0);
  const [skipQueuePrice, setSkipQueuePrice] = useState<number>(0);
  const [savingPricing, setSavingPricing] = useState(false);

  // Commission state (ADMIN only)
  const [affiliateRate, setAffiliateRate] = useState<number>(0);
  const [barOwnerRate, setBarOwnerRate] = useState<number>(0);
  const [platformRate, setPlatformRate] = useState<number>(0);
  const [savingCommission, setSavingCommission] = useState(false);

  // Stats
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (!id) return;

    async function fetchVenue() {
      try {
        const { data } = await api.get(`/venues/${id}`);
        const v: Venue = data.data;
        setVenue(v);

        // Initialize pricing fields
        if (v.songPricing) {
          setBasePrice((v.songPricing as any).basePrice ?? 0);
          setSkipQueuePrice((v.songPricing as any).skipQueuePrice ?? 0);
        }

        // Initialize commission fields
        if (v.commissionConfig) {
          setAffiliateRate(v.commissionConfig.affiliateRate ?? 0);
          setBarOwnerRate(v.commissionConfig.barOwnerRate ?? 0);
          setPlatformRate(v.commissionConfig.platformRate ?? 0);
        }
      } catch {
        toast.error(t('venues.loadError'));
        navigate('/venues');
      } finally {
        setLoading(false);
      }
    }

    async function fetchStats() {
      try {
        const { data } = await api.get(`/venues/${id}/stats`);
        setStats(data.data);
      } catch {
        // Stats may not be available
      }
    }

    fetchVenue();
    fetchStats();
  }, [id, navigate]);

  async function handleSavePricing() {
    if (!id) return;
    setSavingPricing(true);
    try {
      await api.patch(`/venues/${id}/pricing`, {
        basePrice,
        skipQueuePrice,
      });
      toast.success(t('venueDetail.pricingSuccess'));
    } catch (err: any) {
      toast.error(err.response?.data?.error || t('venueDetail.pricingError'));
    } finally {
      setSavingPricing(false);
    }
  }

  async function handleSaveCommission() {
    if (!id) return;
    setSavingCommission(true);
    try {
      await api.patch(`/venues/${id}/commission`, {
        affiliateRate,
        barOwnerRate,
        platformRate,
      });
      toast.success(t('venueDetail.commissionSuccess'));
    } catch (err: any) {
      toast.error(err.response?.data?.error || t('venueDetail.commissionError'));
    } finally {
      setSavingCommission(false);
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-white/5 rounded w-64" />
        <div className="h-40 bg-white/5 rounded" />
      </div>
    );
  }

  if (!venue) {
    return <div className="text-center py-12 text-gray-400">{t('venues.notFound')}</div>;
  }

  const isAdmin = user?.role === UserRole.ADMIN;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/venues')}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold text-white">{venue.name}</h1>
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            venue.isActive ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-gray-400'
          }`}
        >
          {venue.isActive ? t('common.active') : t('common.inactive')}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Venue Info */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-white">{t('venueDetail.info')}</h3>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-gray-400">{t('common.id')}</p>
              <p className="text-sm font-mono text-gray-300">{venue.id}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('venueDetail.address')}</p>
              <p className="text-sm text-gray-300">{venue.address || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('venueDetail.cityState')}</p>
              <p className="text-sm text-gray-300">
                {[venue.city, venue.state].filter(Boolean).join(', ') || '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('venueDetail.country')}</p>
              <p className="text-sm text-gray-300">{venue.country}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('venueDetail.phone')}</p>
              <p className="text-sm text-gray-300">{venue.phone || '-'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('common.createdAt')}</p>
              <p className="text-sm text-gray-300">
                {new Date(venue.createdAt).toLocaleString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
              </p>
            </div>
          </div>

          {/* Stats if available */}
          {stats && (
            <div className="mt-6 pt-4 border-t border-white/10">
              <h4 className="text-sm font-semibold text-gray-300 mb-3">{t('venueDetail.stats')}</h4>
              <div className="grid grid-cols-2 gap-3">
                {stats.totalRevenue !== undefined && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400">{t('venueDetail.totalRevenue')}</p>
                    <p className="text-sm font-bold text-white">
                      {formatBRL(stats.totalRevenue, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                    </p>
                  </div>
                )}
                {stats.totalTransactions !== undefined && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400">{t('venueDetail.transactions')}</p>
                    <p className="text-sm font-bold text-white">{stats.totalTransactions}</p>
                  </div>
                )}
                {stats.barOwnerShare !== undefined && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400">{t('venueDetail.barShare')}</p>
                    <p className="text-sm font-bold text-green-400">
                      {formatBRL(stats.barOwnerShare, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                    </p>
                  </div>
                )}
                {stats.platformShare !== undefined && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-xs text-gray-400">{t('venueDetail.platformShare')}</p>
                    <p className="text-sm font-bold text-primary">
                      {formatBRL(stats.platformShare, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Pricing + Commission */}
        <div className="space-y-6">
          {/* Song Pricing Editor */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold text-white">{t('venueDetail.songPricing')}</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  {t('venueDetail.basePrice')}
                </label>
                <input
                  type="number"
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  className="input-admin"
                  min={0}
                />
                <p className="text-xs text-gray-400 mt-1">
                  {t('venueDetail.displayValue')} {formatBRL(basePrice, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  {t('venueDetail.skipQueuePrice')}
                </label>
                <input
                  type="number"
                  value={skipQueuePrice}
                  onChange={(e) => setSkipQueuePrice(Number(e.target.value))}
                  className="input-admin"
                  min={0}
                />
                <p className="text-xs text-gray-400 mt-1">
                  {t('venueDetail.displayValue')} {formatBRL(skipQueuePrice, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                </p>
              </div>
              <button
                onClick={handleSavePricing}
                disabled={savingPricing}
                className="btn-admin w-full"
              >
                {savingPricing ? t('common.saving') : t('venueDetail.savePricing')}
              </button>
            </div>
          </div>

          {/* Commission Config Editor (ADMIN only) */}
          {isAdmin && (
            <div className="glass-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <Settings className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-semibold text-white">{t('venueDetail.commissionConfig')}</h3>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    {t('venueDetail.affiliateRate')}
                  </label>
                  <input
                    type="number"
                    value={affiliateRate}
                    onChange={(e) => setAffiliateRate(Number(e.target.value))}
                    className="input-admin"
                    min={0}
                    max={100}
                    step={0.1}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    {t('venueDetail.barOwnerRate')}
                  </label>
                  <input
                    type="number"
                    value={barOwnerRate}
                    onChange={(e) => setBarOwnerRate(Number(e.target.value))}
                    className="input-admin"
                    min={0}
                    max={100}
                    step={0.1}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    {t('venueDetail.platformRate')}
                  </label>
                  <input
                    type="number"
                    value={platformRate}
                    onChange={(e) => setPlatformRate(Number(e.target.value))}
                    className="input-admin"
                    min={0}
                    max={100}
                    step={0.1}
                  />
                </div>
                <div className="bg-white/5 rounded-lg p-3">
                  <p className="text-xs text-gray-400">
                    {t('venueDetail.commissionTotal', { total: (affiliateRate + barOwnerRate + platformRate).toFixed(1) })}
                  </p>
                  {affiliateRate + barOwnerRate + platformRate !== 100 && (
                    <p className="text-xs text-amber-400 mt-1">
                      {t('venueDetail.commissionWarning')}
                    </p>
                  )}
                </div>
                <button
                  onClick={handleSaveCommission}
                  disabled={savingCommission}
                  className="btn-admin w-full"
                >
                  {savingCommission ? t('common.saving') : t('venueDetail.saveCommission')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
