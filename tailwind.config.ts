import type { Config } from 'tailwindcss';
import {
  tailwindColors,
  tailwindFontFamily,
  tailwindFontSize,
  tailwindLineHeight,
  tailwindSpacing,
  tailwindTransitionDuration,
} from './src/config/designTokensRefined.ts';

/**
 * Tailwind theme is derived entirely from src/config/designTokensRefined.ts.
 * Tokens are added via `extend` so default utilities remain available.
 */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: tailwindColors,
      fontFamily: tailwindFontFamily,
      fontSize: tailwindFontSize,
      lineHeight: tailwindLineHeight,
      spacing: tailwindSpacing,
      transitionDuration: tailwindTransitionDuration,
      transitionTimingFunction: {
        DEFAULT: 'ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
