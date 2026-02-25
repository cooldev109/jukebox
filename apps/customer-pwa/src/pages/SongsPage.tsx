import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Music, Clock, Zap } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import api from '../services/api.js';
import toast from 'react-hot-toast';
import { formatBRL } from '@jukebox/shared';
import type { Song, Genre } from '@jukebox/shared';
import BottomSheet from '../components/BottomSheet.js';

export default function SongsPage() {
  const { t, i18n } = useTranslation();
  const [songs, setSongs] = useState<Song[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const machineId = useStore((s) => s.machineId);
  const walletBalance = useStore((s) => s.walletBalance);
  const setWalletBalance = useStore((s) => s.setWalletBalance);
  const venue = useStore((s) => s.venue);
  const affiliateCode = useStore((s) => s.affiliateCode);

  const fetchSongs = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (selectedGenre) params.genreId = selectedGenre;
      const { data } = await api.get('/songs', { params });
      setSongs(data.data);
    } catch {
      toast.error(t('songs.loadError'));
    } finally {
      setLoading(false);
    }
  }, [search, selectedGenre]);

  useEffect(() => {
    api
      .get('/songs/genres')
      .then(({ data }) => setGenres(data.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(fetchSongs, 300);
    return () => clearTimeout(timer);
  }, [fetchSongs]);

  async function handleAddToQueue(song: Song, isSkipQueue = false) {
    if (!machineId) {
      toast.error(t('songs.addError'));
      return;
    }

    const price = isSkipQueue
      ? (venue?.songPricing?.skipQueuePrice ?? 500)
      : (venue?.songPricing?.basePrice ?? 200);

    if (walletBalance < price) {
      toast.error(t('songs.insufficientBalance'));
      return;
    }

    try {
      const endpoint = isSkipQueue ? '/queue/skip' : '/queue/add';
      const res = await api.post(endpoint, {
        songId: song.id,
        machineId,
        ...(affiliateCode && { affiliateCode }),
      });
      const newBalance = res.data.data.newBalance;
      if (newBalance !== undefined) setWalletBalance(newBalance);
      toast.success(t('songs.addedToQueue', { title: song.title }));
      setSelectedSong(null);
    } catch (err: any) {
      toast.error(err.response?.data?.error || t('songs.addError'));
    }
  }

  const basePrice = venue?.songPricing?.basePrice ?? 200;
  const skipPrice = venue?.songPricing?.skipQueuePrice ?? 500;

  return (
    <div className="p-4">
      {/* Ambient background */}
      <div
        className="bg-ambient-image"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=60)' }}
      />

      {/* Search */}
      <div className="mb-4">
        <div className="glass-card p-1">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('songs.searchPlaceholder')}
              className="input-premium pl-10"
            />
          </div>
        </div>
      </div>

      {/* Genre filters */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedGenre(null)}
          className={!selectedGenre ? 'pill-active' : 'pill-inactive'}
        >
          {t('songs.allGenres')}
        </button>
        {genres.map((genre, idx) => {
          const vivids = [
            'from-violet-500 to-fuchsia-500',
            'from-pink-500 to-rose-500',
            'from-cyan-500 to-blue-500',
            'from-amber-500 to-orange-500',
            'from-emerald-500 to-teal-500',
            'from-fuchsia-500 to-purple-500',
          ];
          const isActive = selectedGenre === genre.id;
          return (
            <button
              key={genre.id}
              onClick={() => setSelectedGenre(genre.id)}
              className={isActive
                ? `px-4 py-1.5 rounded-full text-sm whitespace-nowrap font-medium text-white bg-gradient-to-r ${vivids[idx % vivids.length]}`
                : 'pill-inactive'
              }
              style={isActive ? { boxShadow: '0 0 18px -3px rgba(124,58,237,0.4)' } : undefined}
            >
              {genre.name}
            </button>
          );
        })}
      </div>

      {/* Song list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card p-3 h-20">
              <div className="shimmer w-full h-full rounded-xl" />
            </div>
          ))}
        </div>
      ) : songs.length === 0 ? (
        <div className="text-center py-12">
          <div className="relative w-20 h-20 mx-auto mb-4 animate-float">
            {/* Outer ring */}
            <div className="absolute inset-0 rounded-full border border-white/[0.06]" />
            {/* Middle ring */}
            <div className="absolute inset-2 rounded-full border border-white/[0.08]" />
            {/* Gradient circle with icon */}
            <div
              className="absolute inset-4 rounded-full flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(99,102,241,0.10))',
                border: '1px solid rgba(139,92,246,0.2)',
                boxShadow: '0 0 30px -5px rgba(139,92,246,0.2)',
              }}
            >
              <Music className="w-6 h-6 text-violet-400/60" />
            </div>
          </div>
          <p className="text-gray-500">{t('songs.emptyState')}</p>
        </div>
      ) : (
        <motion.div className="space-y-2" initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.04 } } }}>
          {songs.map((song) => (
            <motion.button
              key={song.id}
              onClick={() => setSelectedSong(song)}
              className="w-full glass-card-hover p-3 flex items-center gap-3 text-left"
              style={{
                backgroundImage:
                  'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.02) 45%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 55%, transparent 60%)',
              }}
              variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="w-14 h-14 bg-white/5 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden relative">
                {song.coverUrl ? (
                  <>
                    <img src={song.coverUrl} alt="" className="w-full h-full rounded-xl object-cover" />
                    <div
                      className="absolute inset-0 rounded-xl pointer-events-none"
                      style={{
                        background: 'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, transparent 60%)',
                      }}
                    />
                  </>
                ) : (
                  <Music className="w-6 h-6 text-gray-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{song.title}</p>
                <p className="text-gray-500 text-sm truncate">{song.artist?.name}</p>
              </div>
              <span className="bg-gradient-to-r from-violet-500/10 to-indigo-500/10 border border-violet-500/15 px-2.5 py-1 rounded-full text-primary-light text-sm font-semibold flex-shrink-0">
                {formatBRL(basePrice, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
              </span>
            </motion.button>
          ))}
        </motion.div>
      )}

      {/* Song detail bottom sheet */}
      <BottomSheet open={!!selectedSong} onClose={() => setSelectedSong(null)}>
        {selectedSong && (
          <>
            <div className="flex items-center gap-4 mb-6">
              <div
                className="w-24 h-24 bg-white/5 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={
                  selectedSong.coverUrl
                    ? { boxShadow: '0 0 30px -5px rgba(139,92,246,0.25)' }
                    : undefined
                }
              >
                {selectedSong.coverUrl ? (
                  <img
                    src={selectedSong.coverUrl}
                    alt=""
                    className="w-full h-full rounded-2xl object-cover"
                  />
                ) : (
                  <Music className="w-8 h-8 text-gray-600" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-white text-xl font-bold truncate">{selectedSong.title}</h3>
                <p className="text-gray-400">{selectedSong.artist?.name}</p>
                <div className="flex items-center gap-1 text-gray-500 text-sm mt-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.floor(selectedSong.duration / 60)}:
                  {String(selectedSong.duration % 60).padStart(2, '0')}
                </div>
              </div>
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-4" />

            <div className="space-y-3">
              <button
                onClick={() => handleAddToQueue(selectedSong, false)}
                className="btn-primary"
              >
                <span className="relative z-10">
                  {t('songs.addToQueue')} — {formatBRL(basePrice, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
                </span>
              </button>
              <button
                onClick={() => handleAddToQueue(selectedSong, true)}
                className="w-full py-3 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 text-amber-400 font-semibold"
                style={{
                  background: 'linear-gradient(135deg, rgba(245,158,11,0.12), rgba(217,119,6,0.08))',
                  border: '1px solid rgba(245,158,11,0.2)',
                  boxShadow: '0 0 20px -5px rgba(245,158,11,0.15)',
                }}
              >
                <Zap className="w-4 h-4" />
                {t('songs.skipQueue')} — {formatBRL(skipPrice, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}
              </button>
              <button
                onClick={() => setSelectedSong(null)}
                className="w-full text-gray-500 py-2 text-sm hover:text-gray-300 transition-colors"
              >
                {t('common.cancel')}
              </button>
            </div>
          </>
        )}
      </BottomSheet>
    </div>
  );
}
