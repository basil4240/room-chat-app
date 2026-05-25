import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(216 15% 84%)',
        background: 'hsl(210 17% 97%)',
        foreground: 'hsl(222 32% 10%)',
        primary: 'hsl(202 85% 34%)',
        accent: 'hsl(43 91% 52%)',
      },
      boxShadow: {
        soft: '0 10px 24px rgb(15 23 42 / 0.07)',
      },
    },
  },
  plugins: [],
} satisfies Config;
