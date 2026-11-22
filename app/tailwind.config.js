/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#4A9EEA',
          soft: '#EAF4FE',
          deep: '#2E7FD1',
          dark: '#7CB8F5',
        },
        ink: {
          DEFAULT: '#0F172A',
          soft: '#475569',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', '"Noto Sans SC"', '"Microsoft YaHei"', 'sans-serif'],
        display: ['Georgia', '"Times New Roman"', '"Noto Serif SC"', '"Noto Serif CJK SC"', '"Source Han Serif SC"', 'SimSun', 'serif'],
      },
      borderRadius: {
        card: '18px',
      },
      boxShadow: {
        card: '0 18px 44px -30px rgba(15, 23, 42, 0.45)',
        float: '0 14px 30px -16px rgba(74, 158, 234, 0.6)',
      },
    },
  },
  plugins: [],
}
