import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Music, Mail, Lock, AlertCircle } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { UserRole } from '@jukebox/shared';
import api from '../services/api.js';
import { connectAdminSocket } from '../services/socket.js';
import toast from 'react-hot-toast';

const ALLOWED_ROLES = [UserRole.ADMIN, UserRole.EMPLOYEE, UserRole.BAR_OWNER, UserRole.AFFILIATE];

export default function LoginPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const setAuth = useStore((s) => s.setAuth);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const user = data.data.user;

      if (!ALLOWED_ROLES.includes(user.role)) {
        setErrorMsg(t('auth.accessDenied'));
        return;
      }

      setAuth(user, data.data.accessToken);
      connectAdminSocket(data.data.accessToken);
      toast.success(t('auth.loginSuccess'));
      navigate('/');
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
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient background image */}
      <div
        className="bg-ambient-image"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&q=60)', opacity: 0.04 }}
      />
      {/* Ambient background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[500px] h-[500px] rounded-full -top-40 left-1/4 opacity-50" style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.14) 0%, transparent 70%)' }} />
        <div className="absolute w-[400px] h-[400px] rounded-full -bottom-32 -right-20 opacity-40" style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)' }} />
        <div className="absolute w-[300px] h-[300px] rounded-full top-1/3 -left-20 opacity-25" style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)' }} />
      </div>

      {/* Grid pattern */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.015]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />

      <motion.div className="w-full max-w-sm relative" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="text-center mb-8">
          {/* Vinyl disc logo */}
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full animate-glow-pulse" style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.2) 0%, transparent 70%)' }} />
            <div className="relative w-16 h-16 rounded-full flex items-center justify-center" style={{
              background: 'linear-gradient(135deg, #7c3aed, #6366f1, #7c3aed)',
              boxShadow: '0 0 30px -5px rgba(124,58,237,0.4), inset 0 0 15px rgba(0,0,0,0.2)',
            }}>
              <div className="absolute inset-[3px] rounded-full border border-white/10" />
              <div className="absolute inset-[7px] rounded-full border border-white/[0.06]" />
              <div className="absolute inset-[11px] rounded-full border border-white/[0.03]" />
              <Music className="w-6 h-6 text-white relative z-10 drop-shadow-lg" />
            </div>
          </div>

          <h1 className="text-2xl font-bold gradient-text mb-1">Jukebox</h1>
          <p className="text-gray-500 text-sm font-medium">{t('auth.adminSubtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-6 space-y-5" style={{
          boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.04), 0 4px 24px rgba(0,0,0,0.3), 0 0 30px -8px rgba(124,58,237,0.15)',
        }}>
          <div>
            <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2 font-semibold">{t('auth.email')}</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrorMsg(''); }}
                required
                className="input-admin pl-10"
                placeholder="admin@jukebox.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-gray-500 mb-2 font-semibold">{t('auth.password')}</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setErrorMsg(''); }}
                required
                className="input-admin pl-10"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-admin disabled:opacity-50 px-4"
          >
            {loading ? t('auth.loggingIn') : t('auth.login')}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
