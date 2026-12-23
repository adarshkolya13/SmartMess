/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Sidebar — dark forest green, near-black at the edges
        sidebar: {
          DEFAULT: '#0D1F16',
          hover: '#15301F',
          active: '#1F5C3D',
          border: '#1B3527',
        },
        // App surface
        surface: {
          bg: '#F2F6F3',
          card: '#FFFFFF',
        },
        // Brand green — used for primary actions, positive trends, accents
        brand: {
          50: '#EAF7EE',
          100: '#D4F0DC',
          400: '#3E9C6C',
          500: '#1F7A4D',
          600: '#166139',
          700: '#0F4A2B',
        },
        ink: {
          900: '#132018',
          700: '#33473C',
          500: '#6B7C73',
          300: '#A6B3AC',
        },
        amber: {
          bg: '#FFF4E0',
          text: '#B4770B',
          icon: '#F0A93A',
        },
        rose: {
          bg: '#FDEAEA',
          text: '#C0392B',
          icon: '#E3564A',
        },
      },
      borderRadius: {
        card: '20px',
        pill: '999px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(19, 32, 24, 0.04), 0 8px 24px rgba(19, 32, 24, 0.05)',
      },
    },
  },
  plugins: [],
};
