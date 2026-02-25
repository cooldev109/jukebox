import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, Cpu, Store, DollarSign, Bell, Users, LogOut, Music, Globe } from 'lucide-react';
import { useStore } from '../store/useStore.js';
import { connectAdminSocket, disconnectAdminSocket } from '../services/socket.js';
import { UserRole } from '@jukebox/shared';

export default function Sidebar() {
  const { t, i18n } = useTranslation();
  const user = useStore((s) => s.user);
  const accessToken = useStore((s) => s.accessToken);
  const alertCount = useStore((s) => s.alertCount);
  const socketConnected = useStore((s) => s.socketConnected);
  const clearAuth = useStore((s) => s.clearAuth);
  const language = useStore((s) => s.language);
  const setLanguage = useStore((s) => s.setLanguage);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard, roles: undefined },
    { to: '/machines', label: t('nav.machines'), icon: Cpu, roles: undefined },
    { to: '/venues', label: t('nav.venues'), icon: Store, roles: [UserRole.ADMIN, UserRole.EMPLOYEE] },
    { to: '/revenue', label: t('nav.revenue'), icon: DollarSign, roles: [UserRole.ADMIN, UserRole.BAR_OWNER] },
    { to: '/alerts', label: t('nav.alerts'), icon: Bell, roles: undefined },
    { to: '/users', label: t('nav.users'), icon: Users, roles: [UserRole.ADMIN] },
  ];

  useEffect(() => {
    if (accessToken) {
      connectAdminSocket(accessToken);
    }
    return () => {};
  }, [accessToken]);

  function handleLogout() {
    disconnectAdminSocket();
    clearAuth();
    navigate('/login');
  }

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <aside
      className="fixed left-0 top-0 h-full w-64 flex flex-col z-10 border-r border-white/[0.06]"
      style={{
        background: 'linear-gradient(180deg, rgba(16,16,31,0.92) 0%, rgba(6,6,14,0.95) 100%)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
      }}
    >
      {/* Logo */}
      <div className="p-4 border-b border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center animate-glow-pulse"
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #06b6d4, #ec4899, #7c3aed)',
              backgroundSize: '300% 300%',
              animation: 'gradient-shift 6s ease infinite, glow-pulse 3s ease-in-out infinite',
              boxShadow: '0 0 25px -5px rgba(124,58,237,0.4), 0 0 40px -10px rgba(6,182,212,0.15)',
            }}
          >
            <Music className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white leading-tight">Jukebox</h1>
            <span className="text-[10px] text-gray-500 font-medium tracking-wider uppercase">{t('sidebar.adminPanel')}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 mt-2.5 ml-[46px]">
          <span className={`w-1.5 h-1.5 rounded-full transition-colors ${socketConnected ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.5)] animate-pulse' : 'bg-red-400 shadow-[0_0_6px_rgba(248,113,113,0.5)]'}`} />
          <span className="text-[10px] text-gray-600 font-medium">
            {socketConnected ? t('sidebar.connected') : t('sidebar.disconnected')}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {navItems
          .filter((item) => !item.roles || item.roles.includes(user?.role as UserRole))
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 mx-2 rounded-xl text-sm transition-all duration-200 relative ${
                  isActive
                    ? 'text-white font-medium'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-white/[0.04]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <div
                      className="absolute inset-0 rounded-xl"
                      style={{
                        background: 'linear-gradient(135deg, rgba(124,58,237,0.14), rgba(6,182,212,0.05), rgba(99,102,241,0.06))',
                        border: '1px solid rgba(124,58,237,0.18)',
                        boxShadow: '0 0 20px -5px rgba(124,58,237,0.2)',
                      }}
                    />
                  )}
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-gradient-to-b from-cyan-400 via-violet-400 to-pink-400" />
                  )}
                  <item.icon className={`w-[18px] h-[18px] relative z-10 ${isActive ? 'drop-shadow-[0_0_6px_rgba(139,92,246,0.4)]' : ''}`} />
                  <span className="relative z-10">{item.label}</span>
                  {item.to === '/alerts' && alertCount > 0 && (
                    <span className="ml-auto relative z-10 text-white text-[10px] px-1.5 py-0.5 rounded-full font-semibold" style={{
                      background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                      boxShadow: '0 0 10px -2px rgba(239,68,68,0.4)',
                    }}>
                      {alertCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
      </nav>

      {/* User info */}
      <div className="p-4 border-t border-white/[0.06]">
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
            style={{
              background: 'linear-gradient(135deg, #7c3aed, #6366f1)',
              boxShadow: '0 0 12px -3px rgba(124,58,237,0.3)',
            }}
          >
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-[10px] text-gray-600 truncate uppercase tracking-wide font-medium">{user?.role}</p>
          </div>
        </div>
        {/* Language toggle */}
        <div className="flex items-center gap-2 mb-3">
          <Globe className="w-3.5 h-3.5 text-gray-600" />
          <span className="text-xs text-gray-600">{t('sidebar.language')}</span>
          <div className="ml-auto flex rounded-lg overflow-hidden border border-white/10">
            <button
              onClick={() => { setLanguage('pt'); i18n.changeLanguage('pt'); }}
              className={`px-2 py-0.5 text-[10px] font-semibold transition-all ${language === 'pt' ? 'bg-primary text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              PT
            </button>
            <button
              onClick={() => { setLanguage('en'); i18n.changeLanguage('en'); }}
              className={`px-2 py-0.5 text-[10px] font-semibold transition-all ${language === 'en' ? 'bg-primary text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              EN
            </button>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 text-sm text-gray-600 hover:text-red-400 transition-all duration-200 py-1 rounded-lg hover:bg-red-500/[0.04]"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t('common.logout')}
        </button>
      </div>
    </aside>
  );
}
