/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'Roboto', 'Segoe UI', 'sans-serif'] },
      colors: {
        brand: { 50: '#eef6ff', 100: '#d9eaff', 400: '#5a9ff0', 500: '#2b7de9', 600: '#1d64c9', 700: '#1a50a3' },
        ink: { 700: '#334155', 800: '#1e293b', 850: '#141e33', 900: '#0f172a', 950: '#0b1220' },
      },
    },
  },
  plugins: [],
};
