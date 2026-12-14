/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}', './index.html'],
  theme: {
    extend: {
      colors: {
        bg: '#0B0D12',
        surface: '#11141B',
        'surface-2': '#171B24',
        border: '#232834',
        'border-strong': '#2F3644',
        text: '#E7EAF0',
        'text-muted': '#9AA3B2',
        'text-faint': '#6B7385',
        accent: '#38BDF8',
        operational: '#34D399',
        degraded: '#FBBF24',
        down: '#F87171',
        paused: '#6B7385',
      },
      borderRadius: {
        control: '8px',
        card: '12px',
        modal: '16px',
      },
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        '12': ['12px', { lineHeight: '16px' }],
        '13': ['13px', { lineHeight: '18px' }],
        '14': ['14px', { lineHeight: '20px' }],
        '16': ['16px', { lineHeight: '24px' }],
        '20': ['20px', { lineHeight: '28px' }],
        '24': ['24px', { lineHeight: '32px' }],
        '30': ['30px', { lineHeight: '36px' }],
      },
    },
  },
  plugins: [],
}
