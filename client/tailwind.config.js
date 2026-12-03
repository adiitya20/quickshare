/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', '"Nunito"', 'ui-rounded', 'system-ui', 'sans-serif'],
        sans: ['"Nunito"', 'ui-rounded', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: '#1e293b',
        brand: {
          50: '#fff1f2',
          100: '#ffe4e6',
          200: '#fecdd3',
          300: '#fda4af',
          500: '#f43f5e',
          600: '#ef4444',
          700: '#dc2626',
          800: '#b91c1c',
          900: '#991b1b',
        },
        sunny: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
        },
      },
      boxShadow: {
        comic: '0 8px 24px -6px rgba(15, 23, 42, 0.12), 0 3px 0 #e2e8f0',
        'comic-lg': '0 14px 32px -8px rgba(15, 23, 42, 0.14), 0 4px 0 #cbd5e1',
        'comic-sm': '0 2px 8px -2px rgba(15, 23, 42, 0.08), 0 2px 0 #e2e8f0',
      },
    },
  },
  plugins: [],
}
