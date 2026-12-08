/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './app/index.html', './notes/index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF7EF',
        paperDeep: '#F3EDE1',
        ink: '#1E1B18',
        inkSoft: '#5B534A',
        bamboo: {
          DEFAULT: '#7BC67B',
          deep: '#3F8F52',
          dark: '#25603A',
          mist: '#E7F5E4',
          glow: '#A8E6A1',
        },
        amber: { DEFAULT: '#F2B23E', mist: '#FDF0D8' },
        sky: { DEFAULT: '#5FA8D3', mist: '#E4F1FA' },
        berry: { DEFAULT: '#E4658A', mist: '#FCE7EE' },
        panda: { black: '#221F1D', white: '#FFFFFF', gray: '#D9D3C9' },
      },
      fontFamily: {
        display: ['"Baloo 2"', '"Nunito"', 'ui-rounded', 'system-ui', 'sans-serif'],
        sans: ['Nunito', 'ui-rounded', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(30,27,24,.04), 0 12px 28px -12px rgba(37,96,58,.18)',
        lift: '0 2px 4px rgba(30,27,24,.05), 0 24px 48px -18px rgba(37,96,58,.28)',
        pill: '0 2px 6px rgba(30,27,24,.08), inset 0 1px 0 rgba(255,255,255,.7)',
        glow: '0 0 0 4px rgba(123,198,123,.22), 0 10px 24px -10px rgba(63,143,82,.45)',
      },
      keyframes: {
        bob: { '0%,100%': { transform: 'translateY(0) rotate(-1deg)' }, '50%': { transform: 'translateY(-5px) rotate(1.5deg)' } },
        wiggle: { '0%,100%': { transform: 'rotate(-7deg) translateY(0)' }, '25%': { transform: 'rotate(6deg) translateY(-3px)' }, '50%': { transform: 'rotate(-5deg) translateY(1px)' }, '75%': { transform: 'rotate(7deg) translateY(-2px)' } },
        pop: { '0%': { transform: 'scale(.86) translateY(6px)', opacity: '0' }, '60%': { transform: 'scale(1.02) translateY(0)', opacity: '1' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        slideIn: { '0%': { transform: 'translateX(24px)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        riseIn: { '0%': { transform: 'translateY(10px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        drift: { '0%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(-18px,14px,0)' }, '100%': { transform: 'translate3d(0,0,0)' } },
        shimmer: { '0%': { backgroundPosition: '-220% 0' }, '100%': { backgroundPosition: '220% 0' } },
        dash: { to: { strokeDashoffset: '-240' } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(123,198,123,.5)' }, '100%': { boxShadow: '0 0 0 16px rgba(123,198,123,0)' } },
      },
      animation: {
        bob: 'bob 3.6s ease-in-out infinite',
        wiggle: 'wiggle .55s ease-in-out infinite',
        pop: 'pop .28s cubic-bezier(.2,.9,.3,1.3) both',
        slideIn: 'slideIn .3s cubic-bezier(.2,.8,.2,1) both',
        riseIn: 'riseIn .34s cubic-bezier(.2,.8,.2,1) both',
        drift: 'drift 18s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
        dash: 'dash 6s linear infinite',
        pulseRing: 'pulseRing 1.8s ease-out infinite',
      },
    },
  },
  plugins: [],
}