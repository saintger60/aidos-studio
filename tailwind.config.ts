import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx,mdx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        // Terminal palette — warm near-black + amber accent
        bg: {
          DEFAULT: 'hsl(var(--bg))',
          raised: 'hsl(var(--bg-raised))',
          panel: 'hsl(var(--bg-panel))',
        },
        border: {
          DEFAULT: 'hsl(var(--border))',
          strong: 'hsl(var(--border-strong))',
        },
        fg: {
          DEFAULT: 'hsl(var(--fg))',
          dim: 'hsl(var(--fg-dim))',
          comment: 'hsl(var(--fg-comment))',
        },
        amber: {
          DEFAULT: 'hsl(var(--amber))',
          bright: 'hsl(var(--amber-bright))',
          dim: 'hsl(var(--amber-dim))',
        },
        syntax: {
          keyword: 'hsl(var(--syntax-keyword))',
          string: 'hsl(var(--syntax-string))',
          number: 'hsl(var(--syntax-number))',
          comment: 'hsl(var(--syntax-comment))',
          punct: 'hsl(var(--syntax-punct))',
        },
        traffic: {
          red: '#FF6058',
          yellow: '#FFBE2E',
          green: '#28CA41',
        },
        state: {
          ok: 'hsl(var(--state-ok))',
          warn: 'hsl(var(--state-warn))',
          err: 'hsl(var(--state-err))',
        },
      },
      fontFamily: {
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['10px', { lineHeight: '14px' }],
      },
      borderRadius: {
        panel: '10px',
        pill: '999px',
      },
      keyframes: {
        'cursor-blink': {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'cursor-blink': 'cursor-blink 1s step-end infinite',
        'fade-in': 'fade-in 0.2s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
