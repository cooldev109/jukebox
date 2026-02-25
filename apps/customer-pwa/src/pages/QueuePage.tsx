import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Music, ListMusic, Zap, Disc3 } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import api from '../services/api.js';

export default function QueuePage() {
  const { t, i18n } = useTranslation();
  const queue = useStore((s) => s.queue);
  const nowPlaying = useStore((s) => s.nowPlaying);
  const machineId = useStore((s) => s.machineId);
  const setQueue = useStore((s) => s.setQueue);
  const user = useStore((s) => s.user);

  useEffect(() => {
    if (!machineId) return;
    api
      .get(`/queue/${machineId}`)
      .then(({ data }) => {
        setQueue(data.data);
      })
      .catch(() => {});
  }, [machineId, setQueue]);

  const waitingItems = queue.filter((item) => item.status === 'WAITING');

  function estimateWait(position: number) {
    const items = waitingItems.slice(0, position);
    const totalSeconds = items.reduce((sum, item) => sum + (item.song?.duration ?? 0), 0);
    const minutes = Math.ceil(totalSeconds / 60);
    return `~${minutes} min`;
  }

  return (
    <div className="p-4">
      {/* Ambient background */}
      <div
        className="bg-ambient-image"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=60)', opacity: 0.08 }}
      />

      <h2 className="text-lg font-bold gradient-text mb-4">{t('queue.title')}</h2>

      {/* Now playing */}
      {nowPlaying && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card-glow p-4 mb-4"
          style={{
            background:
              'linear-gradient(135deg, rgba(124,58,237,0.08), rgba(99,102,241,0.05))',
          }}
        >
          {/* Decorative gradient line */}
          <div className="h-0.5 bg-gradient-to-r from-transparent via-violet-500/50 to-transparent rounded-full mb-4" />

          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-end gap-0.5">
              {[1, 2, 3].map((i) => {
                const barGradients = ['from-violet-500 to-cyan-400', 'from-pink-500 to-violet-400', 'from-cyan-500 to-pink-400'];
                return (
                <motion.div
                  key={i}
                  className={`w-1 bg-gradient-to-t ${barGradients[i - 1]} rounded-full`}
                  animate={{ height: [4, 12, 4] }}
                  transition={{
                    duration: 0.8,
                    repeat: Infinity,
                    delay: i * 0.15,
                    ease: 'easeInOut',
                  }}
                />
                );
              })}
            </div>
            <span className="text-xs text-primary-light font-semibold uppercase tracking-wider">
              {t('queue.nowPlaying')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div
              className="w-14 h-14 bg-white/5 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden"
              style={
                nowPlaying.song?.coverUrl
                  ? { boxShadow: '0 0 25px -5px rgba(124,58,237,0.4), 0 0 50px -10px rgba(236,72,153,0.15)' }
                  : undefined
              }
            >
              {nowPlaying.song?.coverUrl ? (
                <img
                  src={nowPlaying.song.coverUrl}
                  alt=""
                  className="w-full h-full rounded-xl object-cover"
                />
              ) : (
                <Disc3
                  className="w-7 h-7 text-primary-light animate-spin"
                  style={{
                    animationDuration: '3s',
                    filter: 'drop-shadow(0 0 6px rgba(139,92,246,0.5))',
                  }}
                />
              )}
            </div>
            <div>
              <p className="text-white font-semibold">{nowPlaying.song?.title}</p>
              <p className="text-gray-400 text-sm">{nowPlaying.song?.artist?.name}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Queue */}
      {waitingItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          {/* Vinyl disc effect */}
          <div className="relative w-20 h-20 mx-auto mb-4">
            {/* Outer ring */}
            <div className="absolute inset-0 rounded-full border border-white/[0.06]" />
            {/* Middle ring */}
            <div className="absolute inset-2 rounded-full border border-white/[0.08]" />
            {/* Gradient circle with icon */}
            <div
              className="absolute inset-4 rounded-full flex items-center justify-center"
              style={{
                background:
                  'linear-gradient(135deg, rgba(139,92,246,0.15), rgba(99,102,241,0.10))',
                border: '1px solid rgba(139,92,246,0.2)',
                boxShadow: '0 0 30px -5px rgba(139,92,246,0.2)',
              }}
            >
              <ListMusic className="w-6 h-6 text-violet-400/60" />
            </div>
          </div>
          <p className="text-gray-400 font-medium">{t('queue.empty')}</p>
          <p className="text-gray-600 text-sm mt-1">{t('queue.emptySubtext')}</p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-gray-500 mb-2 font-medium">
            {t('queue.upcoming', { count: waitingItems.length })}
          </p>
          <motion.div
            className="space-y-2"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
          >
            {waitingItems.map((item, index) => (
              <motion.div
                key={item.id}
                className={`glass-card-hover p-3 flex items-center gap-3 ${
                  item.userId === user?.id
                    ? 'animate-border-glow border-primary/30 shadow-glow-sm'
                    : ''
                }`}
                variants={{
                  hidden: { opacity: 0, x: -10 },
                  visible: { opacity: 1, x: 0 },
                }}
              >
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center text-gray-400 text-xs font-semibold flex-shrink-0">
                  {index + 1}
                </span>
                <div className="w-10 h-10 bg-white/5 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {item.song?.coverUrl ? (
                    <img
                      src={item.song.coverUrl}
                      alt=""
                      className="w-full h-full rounded-lg object-cover"
                    />
                  ) : (
                    <Music className="w-4 h-4 text-gray-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">
                    {item.song?.title}
                    {item.isSkipQueue && (
                      <Zap className="w-3 h-3 text-amber-400 inline ml-1" />
                    )}
                  </p>
                  <p className="text-gray-600 text-xs truncate">
                    {item.song?.artist?.name} — {item.user?.name}
                  </p>
                </div>
                <span className="text-gray-600 text-xs flex-shrink-0">{estimateWait(index)}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      )}
    </div>
  );
}
