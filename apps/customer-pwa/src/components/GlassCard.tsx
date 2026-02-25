import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  hover?: boolean;
  glow?: boolean;
  className?: string;
  onClick?: () => void;
}

export default function GlassCard({
  children,
  hover = false,
  glow = false,
  className = '',
  onClick,
}: GlassCardProps) {
  if (hover) {
    return (
      <motion.div
        className={`bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl ${
          glow ? 'shadow-glow-sm' : ''
        } ${className}`}
        whileHover={{ scale: 1.01, backgroundColor: 'rgba(255,255,255,0.07)' }}
        whileTap={{ scale: 0.99 }}
        transition={{ duration: 0.2 }}
        onClick={onClick}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div
      className={`bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl ${
        glow ? 'shadow-glow-sm' : ''
      } ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
