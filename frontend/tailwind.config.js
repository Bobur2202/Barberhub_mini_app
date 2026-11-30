import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#0F172A',
          'blue-dark': '#020617',
          'blue-light': '#F1F5F9',
          orange: '#D97706',
          'orange-hover': '#B45309',
          bg: '#F8FAFC',
          card: '#FFFFFF',
          muted: '#64748B',
          dark: '#0F172A',
        },
      },
      borderRadius: {
        card: '16px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-4px)' },
          '40%, 80%': { transform: 'translateX(4px)' },
        },
      },
      animation: {
        shake: 'shake 0.4s ease-in-out',
        'spin-slow': 'spin 3s linear infinite',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
