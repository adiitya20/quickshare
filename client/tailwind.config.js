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
        ink: '#2b1d19',
        brand: {
          50: '#fff1f0',
          100: '#ffe0dd',
          200: '#ffc4bd',
          300: '#ff9b8f',
          500: '#ef4444',
          600: '#e63946',
          700: '#c82333',
          800: '#a31c29',
          900: '#7d1922',
        },
        sunny: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#ffd166',
          400: '#fbbf24',
          500: '#f59e0b',
        },
        indigo: {
          50: '#fff8db',
          100: '#ffefad',
          200: '#ffe074',
          500: '#f59e0b',
          600: '#e07a24',
          700: '#b85716',
          800: '#8a3e12',
        },
        blue: {
          50: '#eef9ff',
          100: '#d8f1ff',
          700: '#0284c7',
        },
      },
      boxShadow: {
        comic: '0 4px 0 #2b1d19',
        'comic-lg': '0 6px 0 #2b1d19',
        'comic-sm': '0 2px 0 #2b1d19',
      },
    },
  },
  plugins: [],
}
