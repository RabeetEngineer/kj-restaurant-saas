import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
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
        heading: ['var(--font-plus-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-inter)', 'monospace'],
        urdu: ['var(--font-urdu)', 'Noto Nastaliq Urdu', 'serif'],
      },
      colors: {
        brand: {
          primary: 'var(--tenant-primary, #0B2559)',
          'on-primary': 'var(--tenant-on-primary, #FFFFFF)',
          accent: 'var(--tenant-accent, #10B981)',
          'on-accent': 'var(--tenant-on-accent, #FFFFFF)',
          surface: 'var(--tenant-surface, #F8FAFC)',
        },
        kj: {
          rail: 'var(--kj-rail, #0F172A)',
          canvas: 'var(--kj-canvas, #F8FAFC)',
          card: 'var(--kj-card, #FFFFFF)',
          border: 'var(--kj-border, #E2E8F0)',
          'kds-canvas': 'var(--kj-dark-canvas, #0B1220)',
          'kds-card': 'var(--kj-dark-card, #111A2E)',
          'kds-border': 'var(--kj-dark-border, #1E293B)',
          emerald: 'var(--kj-emerald, #10B981)',
          'emerald-hover': 'var(--kj-emerald-hover, #059669)',
          warning: 'var(--kj-warning, #F59E0B)',
          danger: 'var(--kj-danger, #EF4444)',
          muted: 'var(--kj-muted, #64748B)',
          'muted-dark': 'var(--kj-muted-dark, #94A3B8)',
        },
      },
    },
  },
  plugins: [],
};

export default config;
