/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF8F3',
        paper: '#FFFFFF',
        ink: '#1C1917',
        muted: '#7A7168',
        gold: { DEFAULT: '#B08D57', light: '#D8BD8A', dark: '#8C6C38' },
        forest: '#16382E',
        line: '#EAE3D9',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 12px 40px rgba(28,25,23,0.07)',
        float: '0 24px 70px rgba(28,25,23,0.16)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-500px 0' }, '100%': { backgroundPosition: '500px 0' } },
      },
      animation: { fadeUp: 'fadeUp .5s ease both', shimmer: 'shimmer 1.6s linear infinite' },
    },
  },
  plugins: [],
};
