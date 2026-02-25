import { Outlet, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Music, ListMusic, Wallet, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore.js';
import { formatBRL } from '@jukebox/shared';

export default function Layout() {
  const { t, i18n } = useTranslation();
  const walletBalance = useStore((s) => s.walletBalance);
  const venue = useStore((s) => s.venue);

  const navItems = [
    { to: '/songs', icon: Music, label: t('nav.songs') },
    { to: '/queue', icon: ListMusic, label: t('nav.queue') },
    { to: '/wallet', icon: Wallet, label: t('nav.wallet') },
    { to: '/profile', icon: User, label: t('nav.profile') },
  ];

  return (
    <div className="min-h-screen bg-surface flex flex-col relative">
      {/* Ambient background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="bg-orb bg-orb-purple w-[500px] h-[500px] -top-40 -right-40 animate-float" />
        <div className="bg-orb bg-orb-blue w-[400px] h-[400px] top-1/2 -left-40 animate-float-delayed" />
        <div className="bg-orb bg-orb-pink w-[300px] h-[300px] bottom-20 right-10 animate-float-slow" />
        <div className="bg-orb bg-orb-cyan w-[350px] h-[350px] top-1/3 right-1/4 animate-float-slow" />
      </div>

      {/* Header - glass morphism */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06]" style={{
        background: 'linear-gradient(180deg, rgba(6,6,14,0.85) 0%, rgba(6,6,14,0.7) 100%)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
      }}>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-purple-600 flex items-center justify-center shadow-glow-sm animate-glow-pulse">
              <Music className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <span className="font-semibold text-sm text-white block leading-tight">
                {venue?.name || 'Jukebox'}
              </span>
              <span className="text-[10px] text-gray-500 font-medium tracking-wide uppercase">Premium Music</span>
            </div>
          </div>
          <NavLink
            to="/wallet"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold transition-all duration-300 hover:scale-105 group"
            style={{
              background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(6,182,212,0.08))',
              border: '1px solid rgba(124,58,237,0.25)',
              boxShadow: '0 0 20px -5px rgba(124,58,237,0.25), 0 0 40px -10px rgba(6,182,212,0.1)',
            }}
          >
            <Wallet className="w-3.5 h-3.5 text-primary-light group-hover:animate-bounce-subtle" />
            <span className="gradient-text">{formatBRL(walletBalance, i18n.language === 'pt' ? 'pt-BR' : 'en-US')}</span>
          </NavLink>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-24 relative">
        <Outlet />
      </main>

      {/* Bottom Navigation - glass morphism */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.06]" style={{
        background: 'linear-gradient(0deg, rgba(6,6,14,0.92) 0%, rgba(6,6,14,0.75) 100%)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
      }}>
        <div className="flex justify-around py-1.5 px-2 max-w-md mx-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-5 py-2 rounded-2xl text-[11px] transition-all duration-300 relative ${
                  isActive
                    ? 'text-white'
                    : 'text-gray-600 hover:text-gray-400'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute inset-0 rounded-2xl"
                      style={{
                        background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(6,182,212,0.06), rgba(236,72,153,0.04))',
                        border: '1px solid rgba(124,58,237,0.2)',
                      }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon
                    className={`w-5 h-5 relative z-10 transition-all duration-300 ${
                      isActive ? 'drop-shadow-[0_0_12px_rgba(139,92,246,0.7)]' : ''
                    }`}
                  />
                  <span className="relative z-10 font-medium">{label}</span>
                  {isActive && (
                    <motion.div
                      className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-pink-500"
                      layoutId="nav-dot"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
