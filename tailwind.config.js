/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,html}'],
  theme: {
    extend: {
      colors: {
        /* Target tokens (Qwen) */
        paper: {
          DEFAULT: '#F4F5F7',
          2: '#F4F5F7',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          2: '#F4F5F7',
        },
        ink: {
          DEFAULT: '#1F2933',
          2: '#1F2933',
          3: '#3E4C59',
        },
        slate: '#3E4C59',
        muted: '#5F6B7A',
        faint: '#5F6B7A',
        line: {
          DEFAULT: '#E3E6EA',
          2: '#C5CBD3',
        },
        ds: {
          primary: '#0B5CD6',
          'primary-hover': '#0848A8',
          'primary-tint': '#E8F0FE',
          canvas: '#F4F5F7',
          hairline: '#E3E6EA',
          'border-input': '#C5CBD3',
          'body-strong': '#3E4C59',
          error: '#B42318',
          success: '#067647',
          warning: '#B54708',
        },
        brass: {
          DEFAULT: '#0B5CD6',
          2: '#0B5CD6',
          wash: '#E8F0FE',
        },
        ok: {
          DEFAULT: '#067647',
          wash: '#E8F2EC',
        },
        warn: {
          DEFAULT: '#B54708',
          wash: '#FAF0DC',
        },
        bad: {
          DEFAULT: '#B42318',
          wash: '#F8E9E7',
        },
        info: {
          DEFAULT: '#2B5478',
          wash: '#E9F0F6',
        },
        ledger: '#F4F5F7',

        /* Legacy aliases (ARK v1.0) */
        navy: {
          DEFAULT: '#1F2933',
          dark: '#1F2933',
        },
        gold: {
          DEFAULT: '#0B5CD6',
          light: '#E8F0FE',
          dark: '#0848A8',
        },
        lcd: {
          DEFAULT: '#F4F5F7',
          text: '#1F2933',
        },
        cream: '#F4F5F7',
        parchment: '#C5CBD3',
        henequen: {
          cal: '#FAF8F5',
          sisal: '#EFE7D8',
          muro: '#FFFDF9',
          arena: '#E8E2D9',
          anil: '#1A3A5C',
          'anil-deep': '#132D47',
          verde: '#4A7C6F',
          'verde-dark': '#33605A',
          terra: '#B85C38',
          'terra-dark': '#9E4A2A',
          oro: '#C9A227',
          'oro-dark': '#8A6F1A',
          grafito: '#2C2C2C',
          piedra: '#6B6B6B',
        },
      },
      fontFamily: {
        /* Target */
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Inter', 'system-ui', 'sans-serif'],
        /* Legacy */
        playfair: ['Inter', 'system-ui', 'sans-serif'],
        fraunces: ['Inter', 'system-ui', 'sans-serif'],
        orbitron: ['Inter', 'system-ui', 'sans-serif'],
        inter: ['Inter', 'system-ui', 'sans-serif'],
        ibmmono: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        /* Target */
        sh1: '0 1px 2px rgba(31,41,51,.05)',
        sh2: 'none',
        sh3: 'none',
        /* Legacy */
        dome: 'none',
        glass: 'none',
        receipt: 'none',
        tarjeta: '0 1px 2px rgba(31,41,51,.05)',
        pieza: 'none',
      },
      borderRadius: {
        /* Target */
        r1: '3px',
        r2: '5px',
        r3: '8px',
        /* Legacy */
        dome: '8px',
        card: '8px',
        input: '6px',
        xl: '8px',
        '2xl': '8px',
        '3xl': '8px',
      },
    },
  },
  plugins: [],
};
