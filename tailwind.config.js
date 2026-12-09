/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Golos Text"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        // фирменный цвет фабрики — кедр (тёплый терракотовый)
        brand: { 50: '#fbf3ee', 100: '#f6e3d6', 200: '#edc5ab', 300: '#e1a079', 400: '#d27f4f', 500: '#bf6533', 600: '#a65226', 700: '#864220', 800: '#6b361d', 900: '#582e1a' },
        ink: { 900: '#1f1f1e', 800: '#2e2e2c', 700: '#3f3f3c', 600: '#575753', 500: '#73726d', 400: '#8f8e88', 300: '#b5b4ad', 200: '#d9d8d2', 100: '#ecebe6', 50: '#f6f5f1' },
        crit: { 50: '#fdeeee', 100: '#fad9d9', 500: '#d03b3b', 600: '#b52f2f', 700: '#8f2525' },
        warn: { 50: '#fff6e5', 100: '#feeac2', 500: '#e59a06', 600: '#b97a00', 700: '#8a5c00' },
        good: { 50: '#ebf7ea', 100: '#d3efd1', 500: '#1f9a2b', 600: '#16801f', 700: '#0f6417' },
        info: { 50: '#ecf3fc', 100: '#d6e6f9', 500: '#2a78d6', 600: '#1f62b5', 700: '#184f95' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,31,30,0.04), 0 8px 24px -12px rgba(31,31,30,0.12)',
        lift: '0 2px 4px rgba(31,31,30,0.05), 0 22px 48px -20px rgba(31,31,30,0.25)',
      },
    },
  },
  plugins: [],
};
