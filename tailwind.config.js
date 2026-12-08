/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#123C68',
          primary: '#2875B9',
          light: '#EAF2F8',
          bg: '#F4F7FA',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(18, 60, 104, 0.08)',
        elevated: '0 10px 28px -6px rgba(18, 60, 104, 0.14)',
      },
    },
  },
  plugins: [],
};
