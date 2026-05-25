import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(214 18% 86%)',
        background: 'hsl(210 20% 98%)',
        foreground: 'hsl(222 36% 12%)',
        primary: 'hsl(167 76% 32%)',
        accent: 'hsl(28 88% 54%)',
      },
      boxShadow: {
        soft: '0 12px 30px rgb(15 23 42 / 0.08)',
      },
    },
  },
  plugins: [],
} satisfies Config;
