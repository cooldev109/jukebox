import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Music, User, Mail, Phone, Lock, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore.js';
import { connectSocket } from '../services/socket.js';
import api from '../services/api.js';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const setAuth = useStore((s) => s.setAuth);
  const machineId = useStore((s) => s.machineId);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setErrorMsg('');

    if (password !== confirmPassword) {
      setErrorMsg(t('register.passwordMismatch'));
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        name,
        email,
        password,
        ...(phone && { phone }),
      });
      setAuth(data.data.user, data.data.accessToken);
      if (machineId) {
        connectSocket(data.data.accessToken, machineId);
      }
      toast.success(t('register.success'));
      navigate('/songs');
    } catch (err: any) {
      const msg = err.response?.data?.error;
      if (msg?.includes('already exists') || msg?.includes('ja existe')) {
        setErrorMsg(t('register.emailExists'));
      } else if (err.response?.status === 429) {
        setErrorMsg(t('auth.rateLimit'));
      } else {
        setErrorMsg(msg || t('register.failed'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col relative overflow-hidden">
      {/* Hero section with ambient image */}
      <div className="relative h-[28vh] min-h-[180px] overflow-hidden flex-shrink-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1571266028243-3716f02d2c56?w=1200&q=60)',
            opacity: 0.15,
            filter: 'saturate(1.3)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-surface/30 via-transparent to-surface" />
        {/* Spotlight beams */}
        <div className="absolute top-0 left-1/4 w-32 h-full bg-gradient-to-b from-violet-500/10 via-transparent to-transparent rotate-6 blur-xl" />
        <div className="absolute top-0 right-1/3 w-24 h-full bg-gradient-to-b from-cyan-500/8 via-transparent to-transparent -rotate-6 blur-xl" />
        {/* Floating music icons */}
        <motion.div className="absolute top-[20%] left-[15%] text-white/10" animate={{ y: [-5, 5, -5], rotate: [-5, 5, -5] }} transition={{ duration: 5, repeat: Infinity }}>
          <Music className="w-6 h-6" />
        </motion.div>
        <motion.div className="absolute top-[30%] right-[20%] text-white/8" animate={{ y: [5, -5, 5], rotate: [5, -5, 5] }} transition={{ duration: 6, repeat: Infinity, delay: 1 }}>
          <Music className="w-5 h-5" />
        </motion.div>
        <motion.div className="absolute bottom-[25%] left-[60%] text-white/6" animate={{ y: [-3, 6, -3] }} transition={{ duration: 7, repeat: Infinity, delay: 2 }}>
          <Music className="w-4 h-4" />
        </motion.div>
      </div>

      {/* Ambient background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="bg-orb bg-orb-purple w-[500px] h-[500px] -top-40 -left-40" />
        <div className="bg-orb bg-orb-blue w-[400px] h-[400px] -bottom-32 -right-32" />
        <div className="bg-orb bg-orb-pink w-[300px] h-[300px] top-1/3 -right-20" />
      </div>

      {/* Subtle grid pattern */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.015]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="flex-1 flex items-center justify-center p-4">
      <motion.div
        className="w-full max-w-sm relative"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center mb-8">
          {/* Vinyl disc logo with spin + glow-pulse */}
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full animate-glow-pulse" style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(6,182,212,0.15), rgba(236,72,153,0.15))' }} />
            <motion.div
              className="relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #ec4899)', boxShadow: '0 0 30px -5px rgba(124,58,237,0.4)' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <div className="absolute inset-[3px] rounded-full border border-white/10" />
              <div className="absolute inset-[7px] rounded-full border border-white/[0.06]" />
              <div className="absolute inset-[11px] rounded-full border border-white/[0.03]" />
              <Music className="w-6 h-6 text-white relative z-10" />
            </motion.div>
          </div>

          <h1 className="text-2xl font-bold gradient-text-shine mb-1">Jukebox</h1>
          <p className="text-gray-400 text-sm">{t('register.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card-glow p-6 space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2 font-semibold">
              {t('register.name')}
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setErrorMsg(''); }}
                required
                className="input-premium pl-10"
                placeholder={t('register.namePlaceholder')}
              />
            </div>
          </div>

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
              {t('register.phone')}
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setErrorMsg(''); }}
                className="input-premium pl-10"
                placeholder={t('register.phonePlaceholder')}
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
                placeholder={t('register.passwordPlaceholder')}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2 font-semibold">
              {t('register.confirmPassword')}
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setErrorMsg(''); }}
                required
                minLength={6}
                className="input-premium pl-10"
                placeholder={t('register.confirmPasswordPlaceholder')}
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
            <span className="relative z-10">{loading ? t('register.submitting') : t('register.submit')}</span>
          </button>
        </form>

        <p className="text-center text-gray-500 text-sm mt-6">
          {t('register.hasAccount')}{' '}
          <Link to="/login" className="text-primary-light hover:text-primary-500 font-medium transition-colors">
            {t('register.loginLink')}
          </Link>
        </p>
      </motion.div>
      </div>
    </div>
  );
}
