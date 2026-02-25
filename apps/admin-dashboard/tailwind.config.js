/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#7c3aed',
          dark: '#6d28d9',
          light: '#a78bfa',
          50: '#f5f3ff',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
        },
        surface: {
          DEFAULT: '#06060e',
          light: '#10101f',
          lighter: '#1a1a30',
          border: '#2a2a4a',
        },
        accent: {
          green: '#10b981',
          red: '#ef4444',
          yellow: '#f59e0b',
          blue: '#3b82f6',
          pink: '#ec4899',
          cyan: '#06b6d4',
          neonCyan: '#22d3ee',
          magenta: '#d946ef',
          hotPink: '#f472b6',
        },
      },
      boxShadow: {
        'glow-xs': '0 0 10px -3px rgba(124, 58, 237, 0.2)',
        'glow-sm': '0 0 20px -3px rgba(124, 58, 237, 0.3)',
        'glow-md': '0 0 30px -5px rgba(124, 58, 237, 0.4)',
        'glow-lg': '0 0 60px -12px rgba(124, 58, 237, 0.5)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.4)',
        'glass-lg': 'inset 0 1px 0 0 rgba(255,255,255,0.05), 0 12px 40px 0 rgba(0,0,0,0.5)',
        'glow-cyan': '0 0 30px -5px rgba(34, 211, 238, 0.3)',
        'glow-magenta': '0 0 30px -5px rgba(217, 70, 239, 0.3)',
        'glow-vivid': '0 0 40px -5px rgba(124, 58, 237, 0.4), 0 0 60px -10px rgba(236, 72, 153, 0.2)',
        'glow-green': '0 0 20px -5px rgba(16, 185, 129, 0.3)',
        'glow-red': '0 0 20px -5px rgba(239, 68, 68, 0.3)',
      },
      animation: {
        'glow-pulse': 'glow-pulse 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'float-delayed': 'float 6s ease-in-out 2s infinite',
        'gradient-shift': 'gradient-shift 8s ease infinite',
        'slide-up': 'slide-up 0.5s ease-out',
        'scale-in': 'scale-in 0.3s ease-out',
        'gradient-rotate': 'gradient-rotate 6s linear infinite',
        'pulse-vivid': 'pulse-vivid 3s ease-in-out infinite',
      },
      keyframes: {
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 20px -5px rgba(124, 58, 237, 0.3)' },
          '50%': { boxShadow: '0 0 40px -5px rgba(124, 58, 237, 0.6)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '33%': { transform: 'translateY(-8px) rotate(1deg)' },
          '66%': { transform: 'translateY(4px) rotate(-1deg)' },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'gradient-rotate': {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        'pulse-vivid': {
          '0%, 100%': { boxShadow: '0 0 20px -5px rgba(124, 58, 237, 0.3), 0 0 40px -10px rgba(236, 72, 153, 0.15)' },
          '50%': { boxShadow: '0 0 40px -5px rgba(124, 58, 237, 0.5), 0 0 60px -10px rgba(236, 72, 153, 0.3)' },
        },
      },
    },
  },
  plugins: [],
};
