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
        sans: ['var(--font-plus-jakarta)', 'Plus Jakarta Sans', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-plus-jakarta)', 'Plus Jakarta Sans', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-inter)', 'monospace'],
        urdu: ['var(--font-urdu)', 'Noto Nastaliq Urdu', 'serif'],
      },
      colors: {
        brand: {
          DEFAULT: 'var(--color-brand, #0F6B4E)',
          hover: 'var(--color-brand-hover, #0B523B)',
          dark: 'var(--color-brand-dark, #0E2F24)',
          soft: 'var(--color-brand-soft, #E3F0EA)',
          muted: 'var(--color-brand-muted, #E8ECE5)',
          border: 'var(--color-brand-border, #B8D4C6)',
          primary: 'var(--tenant-primary, #0F6B4E)',
          'on-primary': 'var(--tenant-on-primary, #FFFFFF)',
          accent: 'var(--tenant-accent, #0F6B4E)',
          'on-accent': 'var(--tenant-on-accent, #FFFFFF)',
          surface: 'var(--tenant-surface, #F1F3EE)',
        },
        gold: {
          DEFAULT: 'var(--color-gold, #C69749)',
          soft: 'var(--color-gold-soft, #F7EFE1)',
        },
        canvas: 'var(--color-canvas, #F1F3EE)',
        surface: 'var(--color-surface, #FFFFFF)',
        'surface-subtle': 'var(--color-surface-subtle, #E8ECE5)',
        border: {
          DEFAULT: 'var(--color-border, #CFDAD2)',
          strong: 'var(--color-border-strong, #B6C5BA)',
          subtle: 'var(--color-divider, #CFDAD2)',
        },
        ink: {
          primary: 'var(--color-text-primary, #0E1F18)',
          body: 'var(--color-text-body, #42524A)',
          muted: 'var(--color-text-muted, #6C7B72)',
        },
        semantic: {
          success: 'var(--color-success, #26845B)',
          'success-soft': 'var(--color-success-soft, #E7F3EC)',
          warning: 'var(--color-warning, #C48A32)',
          'warning-soft': 'var(--color-warning-soft, #FAF1E2)',
          danger: 'var(--color-danger, #C45454)',
          'danger-soft': 'var(--color-danger-soft, #F9EAEA)',
          purple: 'var(--color-purple, #103A2D)',
          'purple-soft': 'var(--color-purple-soft, #E6F1EB)',
          'kds-slate': 'var(--color-kds-slate, #103A2D)',
        },
        kj: {
          canvas: 'var(--color-canvas, #F6F7F3)',
          card: 'var(--color-surface, #FFFFFF)',
          border: 'var(--color-border, #E3E8DF)',
          divider: 'var(--color-divider, #E3E8DF)',
          'kds-canvas': 'var(--kj-dark-canvas, #0D1512)',
          'kds-card': 'var(--kj-dark-card, #14201B)',
          'kds-border': 'var(--kj-dark-border, #25372E)',
          brand: 'var(--color-brand, #176B52)',
          'brand-hover': 'var(--color-brand-hover, #125640)',
          success: 'var(--color-success, #26845B)',
          warning: 'var(--color-warning, #C48A32)',
          danger: 'var(--color-danger, #C45454)',
          purple: 'var(--color-purple, #103A2D)',
          muted: 'var(--color-text-body, #68736C)',
          'muted-dark': 'var(--kj-muted-dark, #9AA89F)',
        },
      },
      boxShadow: {
        card: '0 4px 16px rgba(14, 31, 24, 0.06)',
        elevated: '0 14px 36px rgba(14, 31, 24, 0.11)',
        dropdown: '0 10px 26px rgba(14, 31, 24, 0.1)',
        'tab-active': '0 1px 4px rgba(14, 31, 24, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
