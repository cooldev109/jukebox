import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Music, AlertCircle, Loader2, Headphones, Disc3, Radio, Mic2, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore.js';
import api from '../services/api.js';
import type { Machine, Venue } from '@jukebox/shared';

/* Floating music icons for the ambient background */
const floatingIcons = [
  { Icon: Headphones, size: 28, x: '12%', y: '18%', delay: 0, duration: 7 },
  { Icon: Disc3, size: 34, x: '78%', y: '12%', delay: 1.5, duration: 8 },
  { Icon: Music, size: 22, x: '85%', y: '55%', delay: 0.8, duration: 6 },
  { Icon: Radio, size: 26, x: '8%', y: '65%', delay: 2, duration: 9 },
  { Icon: Mic2, size: 24, x: '65%', y: '75%', delay: 1, duration: 7 },
  { Icon: Volume2, size: 20, x: '25%', y: '82%', delay: 2.5, duration: 8 },
  { Icon: Music, size: 18, x: '50%', y: '8%', delay: 0.5, duration: 6 },
  { Icon: Headphones, size: 20, x: '92%', y: '35%', delay: 1.8, duration: 7 },
];

export default function JukeboxLanding() {
  const { t } = useTranslation();
  const { machineId } = useParams<{ machineId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setMachine = useStore((s) => s.setMachine);
  const setAffiliateCode = useStore((s) => s.setAffiliateCode);
  const user = useStore((s) => s.user);
  const [machine, setMachineData] = useState<(Machine & { venue: Venue }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const ref = searchParams.get('ref');
    if (ref) {
      setAffiliateCode(ref);
    }
  }, [searchParams, setAffiliateCode]);

  useEffect(() => {
    if (!machineId) return;

    async function fetchMachine() {
      try {
        const { data } = await api.get(`/machines/${machineId}/info`);
        setMachineData(data.data);
        setMachine(machineId!, data.data.venue);
      } catch {
        setError('notFound');
      } finally {
        setLoading(false);
      }
    }

    fetchMachine();
  }, [machineId, setMachine]);

  useEffect(() => {
    if (user && machine) {
      navigate('/songs', { replace: true });
    }
  }, [user, machine, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 flex items-center justify-center">
              <Loader2 className="w-7 h-7 text-primary-light animate-spin" />
            </div>
            <div className="absolute inset-0 rounded-2xl bg-violet-500/10 animate-ping" style={{ animationDuration: '2s' }} />
          </div>
          <span className="text-gray-500 text-sm font-medium">{t('landing.loading')}</span>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/15 flex items-center justify-center mx-auto mb-5" style={{ boxShadow: '0 0 30px -8px rgba(239,68,68,0.2)' }}>
            <AlertCircle className="w-9 h-9 text-red-400" />
          </div>
          <p className="text-red-400 text-lg mb-2 font-semibold">{t('landing.notFound')}</p>
          <p className="text-gray-600 text-sm">{t('landing.checkQR')}</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 overflow-hidden relative">
      {/* ── Ambient Background ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Large gradient orbs */}
        <motion.div
          className="absolute w-[600px] h-[600px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)',
            top: '-15%',
            left: '50%',
            transform: 'translateX(-50%)',
          }}
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.5, 0.8, 0.5],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(99,102,241,0.14) 0%, transparent 70%)',
            bottom: '-10%',
            left: '-10%',
          }}
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.4, 0.7, 0.4],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
        <motion.div
          className="absolute w-[350px] h-[350px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%)',
            bottom: '20%',
            right: '-10%',
          }}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
        />
        <motion.div
          className="absolute w-[300px] h-[300px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(34,211,238,0.08) 0%, transparent 70%)',
            top: '40%',
            right: '-5%',
          }}
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
        />

        {/* Floating music icons */}
        {floatingIcons.map(({ Icon, size, x, y, delay, duration }, i) => (
          <motion.div
            key={i}
            className="absolute text-white/[0.04]"
            style={{ left: x, top: y }}
            animate={{
              y: [-10, 10, -10],
              rotate: [-5, 5, -5],
              opacity: [0.03, 0.07, 0.03],
            }}
            transition={{
              duration,
              repeat: Infinity,
              ease: 'easeInOut',
              delay,
            }}
          >
            <Icon size={size} />
          </motion.div>
        ))}

        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.015]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
      </div>

      {/* ── Main Content ── */}
      <motion.div
        className="text-center w-full max-w-sm relative z-10"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.15 } },
        }}
      >
        {/* Vinyl record / Logo */}
        <motion.div
          className="mb-10 relative"
          variants={{
            hidden: { opacity: 0, scale: 0.8 },
            visible: { opacity: 1, scale: 1 },
          }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Outer glow ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              className="w-40 h-40 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)',
              }}
              animate={{
                scale: [1, 1.3, 1],
                opacity: [0.4, 0.8, 0.4],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>

          {/* Vinyl disc */}
          <div className="relative w-32 h-32 mx-auto">
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{
                background: 'conic-gradient(from 0deg, rgba(124,58,237,0.05), rgba(99,102,241,0.1), rgba(236,72,153,0.05), rgba(124,58,237,0.1), rgba(59,130,246,0.05), rgba(124,58,237,0.05))',
                border: '2px solid rgba(255,255,255,0.06)',
                boxShadow: '0 0 60px -10px rgba(124,58,237,0.3), inset 0 0 30px rgba(0,0,0,0.3)',
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              {/* Vinyl grooves */}
              <div className="absolute inset-3 rounded-full border border-white/[0.03]" />
              <div className="absolute inset-6 rounded-full border border-white/[0.03]" />
              <div className="absolute inset-9 rounded-full border border-white/[0.03]" />
              <div className="absolute inset-12 rounded-full border border-white/[0.04]" />
            </motion.div>

            {/* Center label */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center shadow-glow-md border border-white/10" style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #ec4899)' }}>
                <Music className="w-7 h-7 text-white drop-shadow-lg" />
              </div>
            </div>
          </div>

          {/* Decorative floating music elements */}
          <motion.div
            className="absolute -top-2 -right-2"
            animate={{ y: [-4, 4, -4], rotate: [0, 10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/10 flex items-center justify-center backdrop-blur-sm">
              <Headphones className="w-4 h-4 text-pink-400/60" />
            </div>
          </motion.div>
          <motion.div
            className="absolute -bottom-1 -left-3"
            animate={{ y: [4, -4, 4], rotate: [0, -10, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500/20 to-indigo-500/20 border border-blue-500/10 flex items-center justify-center backdrop-blur-sm">
              <Volume2 className="w-3.5 h-3.5 text-blue-400/60" />
            </div>
          </motion.div>
          <motion.div
            className="absolute top-2 -left-6"
            animate={{ y: [-3, 5, -3], rotate: [0, -8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          >
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-cyan-500/15 to-blue-500/15 border border-cyan-500/10 flex items-center justify-center backdrop-blur-sm">
              <Radio className="w-3 h-3 text-cyan-400/50" />
            </div>
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.div
          className="mb-3"
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 },
          }}
        >
          <h1 className="text-3xl font-extrabold tracking-tight mb-1">
            <span className="gradient-text-shine">{machine?.venue?.name || 'Jukebox'}</span>
          </h1>
        </motion.div>

        <motion.div
          className="mb-10"
          variants={{
            hidden: { opacity: 0, y: 15 },
            visible: { opacity: 1, y: 0 },
          }}
        >
          <p className="text-gray-500 text-sm flex items-center justify-center gap-2">
            <Disc3 className="w-3.5 h-3.5 text-gray-600" />
            {machine?.name}
          </p>
        </motion.div>

        {/* Buttons */}
        <motion.div
          className="space-y-3"
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0 },
          }}
        >
          <button onClick={() => navigate('/login')} className="btn-primary">
            <span className="relative z-10">{t('landing.login')}</span>
          </button>
          <button onClick={() => navigate('/register')} className="btn-secondary">
            {t('landing.register')}
          </button>
        </motion.div>

        {/* Audio equalizer bars */}
        <motion.div
          className="mt-10 flex items-center justify-center gap-1"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1 },
          }}
        >
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <motion.div
              key={i}
              className="w-1 rounded-full"
              style={{
                background: `linear-gradient(to top, ${i % 3 === 0 ? 'rgba(124,58,237,0.5), rgba(6,182,212,0.3)' : i % 3 === 1 ? 'rgba(236,72,153,0.5), rgba(124,58,237,0.3)' : 'rgba(6,182,212,0.5), rgba(236,72,153,0.3)'})`,
              }}
              animate={{ height: [6, 14 + Math.random() * 10, 6] }}
              transition={{
                duration: 0.8 + Math.random() * 0.4,
                repeat: Infinity,
                delay: i * 0.1,
                ease: 'easeInOut',
              }}
            />
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}
