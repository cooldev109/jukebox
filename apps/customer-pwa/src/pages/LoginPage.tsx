import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Music, Mail, Lock, Headphones, Disc3, Radio, Mic2, Volume2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore.js';
import { connectSocket } from '../services/socket.js';
import api from '../services/api.js';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const setAuth = useStore((s) => s.setAuth);
  const machineId = useStore((s) => s.machineId);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth(data.data.user, data.data.accessToken);
      if (machineId) {
        connectSocket(data.data.accessToken, machineId);
      }
      toast.success(t('auth.loginSuccess'));
      navigate('/songs');
    } catch (err: any) {
      const msg = err.response?.data?.error;
      if (msg === 'Invalid email or password') {
        setErrorMsg(t('auth.invalidCredentials'));
      } else if (err.response?.status === 429) {
        setErrorMsg(t('auth.rateLimit'));
      } else {
        setErrorMsg(msg || t('auth.connectionFailed'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col relative overflow-hidden">
      {/* ── Full-screen music background illustration ── */}
      <div className="fixed inset-0 pointer-events-none">
        {/* Large ambient gradient orbs */}
        <motion.div
          className="absolute w-[500px] h-[500px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 65%)',
            top: '-5%',
            left: '30%',
          }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(236,72,153,0.1) 0%, transparent 65%)',
            top: '5%',
            right: '-10%',
          }}
          animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
        <motion.div
          className="absolute w-[350px] h-[350px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 65%)',
            top: '15%',
            left: '-5%',
          }}
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
        />
        <motion.div
          className="absolute w-[300px] h-[300px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(6,182,212,0.1) 0%, transparent 65%)',
            top: '25%',
            right: '10%',
          }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        />

        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.012]" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }} />
      </div>

      {/* ── Top hero area with music imagery ── */}
      <div className="relative w-full h-[38vh] min-h-[260px] flex-shrink-0 overflow-hidden">
        {/* Vivid nightclub background image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1571266028243-3716f02d2c56?w=1200&q=60)',
            opacity: 0.8,
            filter: 'saturate(1.4) brightness(1.1)',
          }}
        />
        {/* Color tint overlay for brand cohesion */}
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(180deg, rgba(124,58,237,0.15) 0%, rgba(6,182,212,0.05) 40%, rgba(6,6,14,0) 100%)',
        }} />

        {/* Spotlight beams */}
        <motion.div
          className="absolute top-0 left-[18%] w-[40px] h-full origin-top"
          style={{
            background: 'linear-gradient(180deg, rgba(124,58,237,0.2) 0%, rgba(6,182,212,0.05) 40%, transparent 70%)',
            transform: 'rotate(-12deg)',
            filter: 'blur(8px)',
          }}
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute top-0 right-[22%] w-[30px] h-full origin-top"
          style={{
            background: 'linear-gradient(180deg, rgba(236,72,153,0.18) 0%, rgba(217,70,239,0.05) 35%, transparent 65%)',
            transform: 'rotate(10deg)',
            filter: 'blur(6px)',
          }}
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        />
        <motion.div
          className="absolute top-0 left-[52%] w-[25px] h-full origin-top"
          style={{
            background: 'linear-gradient(180deg, rgba(6,182,212,0.15) 0%, rgba(99,102,241,0.05) 30%, transparent 60%)',
            transform: 'rotate(5deg)',
            filter: 'blur(10px)',
          }}
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
        />

        {/* Floating music instruments and icons */}
        <motion.div
          className="absolute top-[15%] left-[8%]"
          animate={{ y: [-6, 6, -6], rotate: [-3, 3, -3] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.12), rgba(99,102,241,0.06))',
            border: '1px solid rgba(124,58,237,0.1)',
            backdropFilter: 'blur(8px)',
          }}>
            <Headphones className="w-7 h-7 text-violet-400/50" />
          </div>
        </motion.div>

        <motion.div
          className="absolute top-[10%] right-[12%]"
          animate={{ y: [5, -8, 5], rotate: [2, -4, 2] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, rgba(236,72,153,0.1), rgba(219,39,119,0.05))',
            border: '1px solid rgba(236,72,153,0.08)',
            backdropFilter: 'blur(8px)',
          }}>
            <Mic2 className="w-6 h-6 text-pink-400/40" />
          </div>
        </motion.div>

        <motion.div
          className="absolute top-[40%] left-[15%]"
          animate={{ y: [-5, 7, -5], rotate: [-2, 5, -2] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        >
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(37,99,235,0.05))',
            border: '1px solid rgba(59,130,246,0.08)',
            backdropFilter: 'blur(8px)',
          }}>
            <Radio className="w-5 h-5 text-blue-400/40" />
          </div>
        </motion.div>

        <motion.div
          className="absolute top-[35%] right-[8%]"
          animate={{ y: [4, -6, 4], rotate: [3, -3, 3] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        >
          <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, rgba(6,182,212,0.08), rgba(8,145,178,0.04))',
            border: '1px solid rgba(6,182,212,0.08)',
            backdropFilter: 'blur(8px)',
          }}>
            <Volume2 className="w-5 h-5 text-cyan-400/40" />
          </div>
        </motion.div>

        <motion.div
          className="absolute top-[55%] left-[40%]"
          animate={{ y: [-4, 5, -4], rotate: [-5, 5, -5] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
        >
          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.08), rgba(139,92,246,0.04))',
            border: '1px solid rgba(124,58,237,0.06)',
            backdropFilter: 'blur(8px)',
          }}>
            <Music className="w-4 h-4 text-violet-400/30" />
          </div>
        </motion.div>

        {/* Center vinyl record */}
        <div className="absolute top-[18%] left-1/2 -translate-x-1/2">
          <motion.div
            className="relative w-28 h-28"
            animate={{ rotate: 360 }}
            transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          >
            <div className="absolute inset-0 rounded-full" style={{
              background: 'conic-gradient(from 0deg, rgba(124,58,237,0.06), rgba(99,102,241,0.1), rgba(236,72,153,0.04), rgba(124,58,237,0.08), rgba(59,130,246,0.04), rgba(124,58,237,0.06))',
              border: '1.5px solid rgba(255,255,255,0.04)',
              boxShadow: '0 0 50px -10px rgba(124,58,237,0.2)',
            }}>
              <div className="absolute inset-3 rounded-full border border-white/[0.03]" />
              <div className="absolute inset-6 rounded-full border border-white/[0.03]" />
              <div className="absolute inset-9 rounded-full border border-white/[0.04]" />
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{
                background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #ec4899)',
                boxShadow: '0 0 30px -5px rgba(124,58,237,0.5), 0 0 15px -3px rgba(6,182,212,0.3)',
                border: '1px solid rgba(255,255,255,0.15)',
              }}>
                <Disc3 className="w-6 h-6 text-white/90" />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Floating music note particles */}
        {[
          { x: '25%', y: '60%', delay: 0, size: 6 },
          { x: '70%', y: '20%', delay: 1.5, size: 4 },
          { x: '80%', y: '55%', delay: 3, size: 5 },
          { x: '15%', y: '30%', delay: 2, size: 3 },
          { x: '60%', y: '65%', delay: 4, size: 4 },
          { x: '45%', y: '15%', delay: 1, size: 3 },
        ].map((p, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              background: 'rgba(139, 92, 246, 0.3)',
              boxShadow: '0 0 8px rgba(139, 92, 246, 0.2)',
            }}
            animate={{
              y: [-10, -30],
              opacity: [0, 0.6, 0],
              scale: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              delay: p.delay,
              ease: 'easeOut',
            }}
          />
        ))}

        {/* Bottom fade to surface */}
        <div className="absolute bottom-0 left-0 right-0 h-24" style={{
          background: 'linear-gradient(0deg, #06060e 0%, transparent 100%)',
        }} />
      </div>

      {/* ── Login form pushed down ── */}
      <div className="flex-1 flex flex-col items-center px-4 pb-8 -mt-10 relative z-10">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          {/* Logo */}
          <div className="text-center mb-7">
            <div className="relative w-16 h-16 mx-auto mb-4">
              <motion.div
                className="absolute -inset-3 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)' }}
                animate={{ scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div className="relative w-16 h-16 rounded-full flex items-center justify-center" style={{
                background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #ec4899)',
                boxShadow: '0 0 30px -5px rgba(124,58,237,0.5), 0 0 20px -5px rgba(6,182,212,0.3), inset 0 0 15px rgba(0,0,0,0.2)',
              }}>
                <div className="absolute inset-[3px] rounded-full border border-white/10" />
                <div className="absolute inset-[7px] rounded-full border border-white/[0.06]" />
                <div className="absolute inset-[11px] rounded-full border border-white/[0.03]" />
                <Music className="w-6 h-6 text-white relative z-10 drop-shadow-lg" />
              </div>
            </div>
            <h1 className="text-2xl font-bold gradient-text-shine mb-1">Jukebox</h1>
            <p className="text-gray-500 text-sm">{t('login.subtitle')}</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="glass-card-glow p-6 space-y-5">
            <div>
              <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2 font-semibold">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setErrorMsg(''); }}
                  required
                  className="input-premium pl-10"
                  placeholder={t('login.emailPlaceholder')}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2 font-semibold">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrorMsg(''); }}
                  required
                  minLength={6}
                  className="input-premium pl-10"
                  placeholder="******"
                />
              </div>
            </div>

            {/* Inline feedback message */}
            <AnimatePresence>
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl" style={{
                    background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(217,119,6,0.04))',
                    border: '1px solid rgba(245,158,11,0.15)',
                  }}>
                    <AlertCircle className="w-4 h-4 text-amber-400/80 flex-shrink-0" />
                    <p className="text-amber-300/90 text-sm">{errorMsg}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">
              <span className="relative z-10">{loading ? t('auth.loggingIn') : t('auth.login')}</span>
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            {t('login.noAccount')}{' '}
            <Link to="/register" className="text-primary-light hover:text-primary-500 font-medium transition-colors">
              {t('login.registerLink')}
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
