// Luxury Editorial Palette
export const colors = {
  // Base
  ivory: '#F7F6F2',
  white: '#FFFFFF',
  black: '#000000',

  // Text
  'text-primary': '#111111',
  'text-secondary': '#666666',
  'text-tertiary': '#999999',

  // Accents
  burgundy: '#58252D',
  'burgundy-light': '#8B5A6E',
  'burgundy-dark': '#3D1F28',

  // Luxury
  gold: '#D4AF37',
  'gold-light': '#E8D4A8',

  // Neutrals (for depth and hierarchy)
  'gray-100': '#F5F5F5',
  'gray-200': '#EBEBEB',
  'gray-300': '#E0E0E0',
  'gray-400': '#BDBDBD',
  'gray-500': '#9E9E9E',
  'gray-600': '#757575',
};

export const typography = {
  // Display: Large, sparse headers
  'display-xl': {
    fontFamily: ["'Playfair Display'", 'serif'],
    fontSize: '72px',
    lineHeight: '1.1',
    fontWeight: 500,
    letterSpacing: '-0.02em',
  },
  'display-lg': {
    fontFamily: ["'Playfair Display'", 'serif'],
    fontSize: '56px',
    lineHeight: '1.15',
    fontWeight: 500,
    letterSpacing: '-0.01em',
  },
  'display-md': {
    fontFamily: ["'Playfair Display'", 'serif'],
    fontSize: '44px',
    lineHeight: '1.2',
    fontWeight: 500,
    letterSpacing: '0',
  },

  // Heading: Section headers
  'heading-lg': {
    fontFamily: ["'Playfair Display'", 'serif'],
    fontSize: '32px',
    lineHeight: '1.25',
    fontWeight: 500,
    letterSpacing: '0',
  },
  'heading-md': {
    fontFamily: ["'Playfair Display'", 'serif'],
    fontSize: '24px',
    lineHeight: '1.3',
    fontWeight: 500,
    letterSpacing: '0.5px',
  },
  'heading-sm': {
    fontFamily: ["'Playfair Display'", 'serif'],
    fontSize: '18px',
    lineHeight: '1.4',
    fontWeight: 500,
    letterSpacing: '0.5px',
  },

  // Body: Regular text
  'body-lg': {
    fontFamily: ["'Inter'", 'sans-serif'],
    fontSize: '18px',
    lineHeight: '1.7',
    fontWeight: 400,
  },
  'body-md': {
    fontFamily: ["'Inter'", 'sans-serif'],
    fontSize: '16px',
    lineHeight: '1.75',
    fontWeight: 400,
  },
  'body-sm': {
    fontFamily: ["'Inter'", 'sans-serif'],
    fontSize: '14px',
    lineHeight: '1.6',
    fontWeight: 400,
  },

  // Caption: Small labels
  'caption': {
    fontFamily: ["'Inter'", 'sans-serif'],
    fontSize: '12px',
    lineHeight: '1.5',
    fontWeight: 500,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  },
};

export const fontFamily = {
  serif: ["'Playfair Display'", 'serif'],
  sans: ["'Inter'", 'sans-serif'],
};

// Luxury spacing: More breathing room
export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '64px',
  '4xl': '80px',
  '5xl': '120px',
};

// Layout breakpoints
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

// Transitions: Purposeful, not flashy
export const transitions = {
  'fast': '150ms ease-out',
  'base': '250ms ease-out',
  'slow': '400ms ease-out',
};
