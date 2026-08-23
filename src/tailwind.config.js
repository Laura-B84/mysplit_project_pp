module.exports = {
  content: ['./app.jsx'],
  theme: {
    extend: {
      colors: {
        bg: '#F6F4EF',
        ink: '#1E1F24',
        accent: '#6C55D9',
        accentDark: '#5A45BE',
        lime: '#D8F36A',
        limeDark: '#C3DE52',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '20px',
        '3xl': '24px',
      },
      boxShadow: {
        soft: '0 4px 24px rgba(30,31,36,0.07)',
        softer: '0 2px 10px rgba(30,31,36,0.05)',
        glow: '0 6px 20px rgba(108,85,217,0.35)',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: 0, transform: 'translateY(10px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        popIn: {
          '0%': { opacity: 0, transform: 'scale(0.96)' },
          '100%': { opacity: 1, transform: 'scale(1)' },
        },
        slideDown: {
          '0%': { opacity: 0, maxHeight: '0px' },
          '100%': { opacity: 1, maxHeight: '600px' },
        },
        toastIn: {
          '0%': { opacity: 0, transform: 'translate(-50%, 12px)' },
          '100%': { opacity: 1, transform: 'translate(-50%, 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        fadeInUp: 'fadeInUp 0.45s ease both',
        fadeIn: 'fadeIn 0.3s ease both',
        popIn: 'popIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both',
        slideDown: 'slideDown 0.3s ease both',
        toastIn: 'toastIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both',
        shimmer: 'shimmer 1.4s infinite linear',
      },
    },
  },
  plugins: [],
};
