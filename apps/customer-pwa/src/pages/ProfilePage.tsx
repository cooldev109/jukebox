import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Wallet, LogOut, ChevronRight, Globe } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { disconnectSocket } from '../services/socket.js';

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const user = useStore((s) => s.user);
  const clearAuth = useStore((s) => s.clearAuth);
  const language = useStore((s) => s.language);
  const setLanguage = useStore((s) => s.setLanguage);
  const navigate = useNavigate();

  function handleLanguageToggle() {
    const newLang = language === 'pt' ? 'en' : 'pt';
    setLanguage(newLang);
    i18n.changeLanguage(newLang);
  }

  function handleLogout() {
    disconnectSocket();
    clearAuth();
    navigate('/login');
  }

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <motion.div
      className="p-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Ambient header image — no bg-surface behind image, fully visible */}
      <div className="relative -mx-4 -mt-4 mb-6 h-40 overflow-hidden bg-black">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=60)',
            filter: 'saturate(1.5) brightness(0.85)',
          }}
        />
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(180deg, transparent 0%, rgba(6,6,14,0.4) 70%, rgba(6,6,14,1) 100%)',
        }} />
      </div>

      <h2 className="text-lg font-bold gradient-text mb-6">{t('profile.title')}</h2>

      <div className="glass-card-glow p-5 mb-6">
        <div className="flex items-center gap-4">
          {/* Avatar with decorative rings */}
          <div className="relative flex-shrink-0">
            {/* Outer decorative ring */}
            <div className="absolute -inset-2 rounded-2xl border border-white/5" />
            {/* Inner decorative ring */}
            <div className="absolute -inset-1 rounded-2xl border border-white/10" />
            <div
              className="w-[72px] h-[72px] rounded-2xl flex items-center justify-center text-2xl font-bold text-white relative"
              style={{
                background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #ec4899)',
                boxShadow: '0 0 25px -5px rgba(124,58,237,0.4), 0 0 40px -10px rgba(6,182,212,0.2)',
              }}
            >
              {initial}
            </div>
          </div>
          <div>
            <p className="text-white font-semibold text-lg">{user?.name}</p>
            <p className="text-gray-400 text-sm">{user?.email}</p>
            {user?.phone && <p className="text-gray-600 text-sm">{user.phone}</p>}
          </div>
        </div>
        {/* Decorative divider inside card */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mt-5" />
      </div>

      <div className="space-y-2">
        <button
          className="w-full glass-card-hover p-4 text-left text-white flex items-center gap-3 group transition-all duration-200"
          style={{
            backgroundImage:
              'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.02) 45%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 55%, transparent 60%)',
          }}
          onClick={() => navigate('/wallet')}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/15 to-cyan-400/10 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-primary-light" />
          </div>
          <span className="flex-1 font-medium">{t('profile.myWallet')}</span>
          <ChevronRight className="w-4 h-4 text-gray-600 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>

        <button
          className="w-full glass-card-hover p-4 text-left text-white flex items-center gap-3 group transition-all duration-200"
          style={{
            backgroundImage:
              'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.02) 45%, rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.02) 55%, transparent 60%)',
          }}
          onClick={handleLanguageToggle}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/15 to-blue-400/10 flex items-center justify-center">
            <Globe className="w-5 h-5 text-blue-400" />
          </div>
          <span className="flex-1 font-medium">{t('profile.language')}</span>
          <span className="text-sm font-semibold text-primary-light px-3 py-1 rounded-full" style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(99,102,241,0.1))',
            border: '1px solid rgba(124,58,237,0.2)',
          }}>
            {language === 'pt' ? 'PT' : 'EN'}
          </span>
        </button>

        <button
          onClick={handleLogout}
          className="w-full rounded-2xl p-4 text-left text-red-400 flex items-center gap-3 group transition-all duration-200"
          style={{
            background: 'rgba(239,68,68,0.03)',
            border: '1px solid rgba(239,68,68,0.08)',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow =
              '0 0 20px -5px rgba(239,68,68,0.1)';
            (e.currentTarget as HTMLButtonElement).style.background =
              'rgba(239,68,68,0.06)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.boxShadow = 'none';
            (e.currentTarget as HTMLButtonElement).style.background =
              'rgba(239,68,68,0.03)';
          }}
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/10 to-red-400/5 flex items-center justify-center">
            <LogOut className="w-5 h-5 text-red-400" />
          </div>
          <span className="flex-1 font-medium">{t('common.logout')}</span>
          <ChevronRight className="w-4 h-4 text-red-400/50 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.div>
  );
}
