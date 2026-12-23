/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff1f3',
          100: '#ffe4e8',
          200: '#fecdd6',
          300: '#fea3b4',
          400: '#fd6d88',
          500: '#fa2d48', // Apple Music Red
          600: '#e51636',
          700: '#c10d29',
          800: '#a00f26',
          900: '#851325',
          DEFAULT: '#fa2d48',
        },
        surface: {
          deep: '#07070a',
          base: '#0c0c12',
          card: '#13131c',
          panel: '#181824',
          overlay: 'rgba(12, 12, 18, 0.85)',
          border: 'rgba(255, 255, 255, 0.07)',
          borderHover: 'rgba(255, 255, 255, 0.16)',
        },
        accent: {
          purple: '#8A2BE2',
          pink: '#FF2D78',
          blue: '#0071E3',
          cyan: '#06b6d4',
          amber: '#f59e0b',
          emerald: '#10b981',
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glass-glow': '0 0 25px rgba(250, 45, 72, 0.25)',
        'card': '0 10px 30px -10px rgba(0,0,0,0.5)',
        'player': '0 -10px 40px rgba(0, 0, 0, 0.75)',
        'glow-accent': '0 0 30px -5px rgba(250, 45, 72, 0.45)',
      },
      backdropBlur: {
        'xs': '2px',
        'md': '12px',
        'lg': '16px',
        'xl': '24px',
      },
      animation: {
        'spin-slow': 'spin 8s linear infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'equalizer': 'equalizer 1.2s ease-in-out infinite alternate',
      },
      keyframes: {
        equalizer: {
          '0%': { height: '15%' },
          '100%': { height: '100%' },
        }
      }
    },
  },
  plugins: [],
}
