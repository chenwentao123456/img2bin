import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          '"Segoe UI"',
          'system-ui',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
      colors: {
        canvas: 'var(--color-canvas-grey)',
        surface: 'var(--color-white)',
        subtle: 'var(--color-subtle-grey)',
        line: 'var(--color-border-grey)',
        ink: 'var(--color-ink)',
        muted: 'var(--color-muted-grey)',
        accent: 'var(--color-link-blue)',
        success: 'var(--color-success)',
        'success-hover': 'var(--color-success-hover)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
      borderRadius: {
        gh: '6px',
      },
      transitionDuration: {
        '80': '80ms',
      },
    },
  },
  plugins: [],
} satisfies Config;
