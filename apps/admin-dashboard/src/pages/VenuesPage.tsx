import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import api from '../services/api.js';
import type { Venue } from '@jukebox/shared';

export default function VenuesPage() {
  const { t, i18n } = useTranslation();
  const [venues, setVenues] = useState<(Venue & { _machineCount?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchVenues() {
      try {
        const { data } = await api.get('/venues', { params: { perPage: '100' } });
        const venueList = data.data || [];

        // Try to enrich with machine counts by fetching all machines
        try {
          const { data: machinesData } = await api.get('/machines', { params: { perPage: '200' } });
          const machinesList = machinesData.data || [];

          const enriched = venueList.map((v: Venue) => ({
            ...v,
            _machineCount: machinesList.filter((m: any) => m.venueId === v.id).length,
          }));
          setVenues(enriched);
        } catch {
          setVenues(venueList);
        }
      } catch {
        // handled by interceptor
      } finally {
        setLoading(false);
      }
    }

    fetchVenues();
  }, []);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-primary/10">
          <MapPin className="w-6 h-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-white">{t('venues.title')}</h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="glass-card p-4 animate-pulse h-20" />
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-white/5 border-b border-white/10">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('venues.colName')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('venues.colCity')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('venues.colStatus')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('venues.colMachines')}</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-gray-400">{t('venues.colCreatedAt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {venues.map((venue) => (
                <tr
                  key={venue.id}
                  className="hover:bg-white/5 cursor-pointer transition-colors"
                  onClick={() => navigate(`/venues/${venue.id}`)}
                >
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-white">{venue.name}</p>
                    {venue.address && (
                      <p className="text-xs text-gray-400">{venue.address}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {[venue.city, venue.state].filter(Boolean).join(', ') || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        venue.isActive
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-white/5 text-gray-400'
                      }`}
                    >
                      {venue.isActive ? t('common.active') : t('common.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {venue._machineCount ?? '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-400">
                    {new Date(venue.createdAt).toLocaleDateString(i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                  </td>
                </tr>
              ))}
              {venues.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-400">
                    {t('venues.emptyState')}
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
