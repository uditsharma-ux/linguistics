import { colors, fontFamily, spacing } from './src/config/designTokens.js';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors,
      fontFamily,
      spacing,
    },
  },
  plugins: [],
};
