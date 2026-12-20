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
        sans: ['var(--font-inter)', 'var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-plus-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-inter)', 'monospace'],
        urdu: ['var(--font-urdu)', 'Noto Nastaliq Urdu', 'serif'],
      },
      colors: {
        brand: {
          DEFAULT: 'var(--color-brand, #0D6EFD)',
          hover: 'var(--color-brand-hover, #0A58CA)',
          soft: 'var(--color-brand-soft, #EFF6FF)',
          border: 'var(--color-brand-border, #BFDBFE)',
          primary: 'var(--tenant-primary, #0D6EFD)',
          'on-primary': 'var(--tenant-on-primary, #FFFFFF)',
          accent: 'var(--tenant-accent, #0D6EFD)',
          'on-accent': 'var(--tenant-on-accent, #FFFFFF)',
          surface: 'var(--tenant-surface, #F8FAFC)',
        },
        canvas: 'var(--color-canvas, #F8FAFC)',
        surface: 'var(--color-surface, #FFFFFF)',
        'surface-subtle': 'var(--color-surface-subtle, #F3F4F6)',
        border: {
          DEFAULT: 'var(--color-border, #E5E7EB)',
          subtle: 'var(--color-divider, #EDF2F7)',
        },
        ink: {
          primary: 'var(--color-text-primary, #111827)',
          muted: 'var(--color-text-muted, #6B7280)',
        },
        semantic: {
          success: 'var(--color-success, #16A34A)',
          'success-soft': 'var(--color-success-soft, #DCFCE7)',
          warning: 'var(--color-warning, #F59E0B)',
          'warning-soft': 'var(--color-warning-soft, #FEF3C7)',
          danger: 'var(--color-danger, #EF4444)',
          'danger-soft': 'var(--color-danger-soft, #FEE2E2)',
          purple: 'var(--color-purple, #8B5CF6)',
          'purple-soft': 'var(--color-purple-soft, #F3E8FF)',
          'kds-slate': 'var(--color-kds-slate, #3B4A62)',
        },
        kj: {
          canvas: 'var(--color-canvas, #F8FAFC)',
          card: 'var(--color-surface, #FFFFFF)',
          border: 'var(--color-border, #E5E7EB)',
          divider: 'var(--color-divider, #EDF2F7)',
          'kds-canvas': 'var(--kj-dark-canvas, #0B1220)',
          'kds-card': 'var(--kj-dark-card, #111A2E)',
          'kds-border': 'var(--kj-dark-border, #1E293B)',
          brand: 'var(--color-brand, #0D6EFD)',
          'brand-hover': 'var(--color-brand-hover, #0A58CA)',
          success: 'var(--color-success, #16A34A)',
          warning: 'var(--color-warning, #F59E0B)',
          danger: 'var(--color-danger, #EF4444)',
          purple: 'var(--color-purple, #8B5CF6)',
          muted: 'var(--color-text-muted, #6B7280)',
          'muted-dark': 'var(--kj-muted-dark, #94A3B8)',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(17, 24, 39, 0.04)',
        'tab-active': '0 1px 3px 0 rgba(17, 24, 39, 0.08), 0 1px 2px -1px rgba(17, 24, 39, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;
