/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#070a12',
          900: '#0a0e17',
          850: '#0d121c',
          800: '#111726',
          700: '#1a2233',
          600: '#263044',
          500: '#3d4a63',
          400: '#64748b',
          300: '#94a3b8',
          200: '#c2cad6',
          100: '#eef1f6',
        },
        paper: {
          100: '#eeece4',
          400: '#a9a495',
        },
        signal: { 500: '#22d3ee', 400: '#67e3f5', bg: '#082a31' },
        publish: { 500: '#34d399', 400: '#6ee7b7', bg: '#0b2a20' },
        reject: { 500: '#f87171', 400: '#fca5a5', bg: '#2c1414' },
        defer: { 500: '#f59e0b', 400: '#fbbf5a', bg: '#2b1e08' },
        evaluate: { 500: '#a78bfa', 400: '#c4b0fc', bg: '#1f1a35' },
        blue: { 500: '#38bdf8', 400: '#7dd3fc', bg: '#0c2536' },
        violet: { 500: '#c084fc', 400: '#d8aefc', bg: '#241a34' },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.04), 0 20px 40px -24px rgba(0,0,0,0.8)',
      },
    },
  },
  plugins: [],
}
