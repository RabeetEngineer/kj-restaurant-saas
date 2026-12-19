import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/shared/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-plus-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-inter)', 'monospace'],
        urdu: ['var(--font-urdu)', 'serif'],
      },
      colors: {
        brand: {
          primary: 'var(--tenant-primary, #0B2559)',
          'on-primary': 'var(--tenant-on-primary, #FFFFFF)',
          accent: 'var(--tenant-accent, #059669)',
          'on-accent': 'var(--tenant-on-accent, #FFFFFF)',
          surface: 'var(--tenant-surface, #F4F8FB)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
