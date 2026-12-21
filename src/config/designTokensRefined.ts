/**
 * LINGUISTICS — Refined Design Tokens
 *
 * Single source of truth for colors, typography, spacing and transitions.
 * Palette: monochromatic charcoal/ivory + burgundy accent. No gold/metallic accents.
 *
 * Accessibility rules encoded here:
 * - Minimum font size is 11px (the `label` style).
 * - Body text colors meet WCAG AA 4.5:1 on white and ivory backgrounds.
 *   `textTertiary` (#999999) does NOT meet 4.5:1 and must only be used for
 *   disabled/placeholder/decorative text, never for meaningful content.
 */

export interface ColorTokens {
  ivory: string;
  white: string;
  charcoal: string;
  charcoalDark: string;
  charcoalMedium: string;
  burgundy: string;
  burgundyLight: string;
  burgundyDark: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  borderLight: string;
  borderDefault: string;
  bgHover: string;
}

export interface TextStyle {
  fontFamily: 'display' | 'body';
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
  fontStyle?: 'normal' | 'italic';
  textTransform?: 'none' | 'uppercase';
}

export interface TypographyTokens {
  fontFamily: {
    display: readonly string[];
    body: readonly string[];
  };
  styles: {
    displayXl: TextStyle;
    displayLg: TextStyle;
    heading: TextStyle;
    bodyGenerous: TextStyle;
    body: TextStyle;
    bodyLg: TextStyle;
    detail: TextStyle;
    label: TextStyle;
  };
  /** Minimum allowed font size in px (accessibility mandate). */
  minFontSizePx: number;
}

export interface SpacingTokens {
  xs: string;
  sm: string;
  md: string;
  lg: string;
  xl: string;
  '2xl': string;
  '3xl': string;
  '4xl': string;
}

export interface TransitionToken {
  duration: string;
  easing: string;
  /** Shorthand, e.g. "150ms ease-out" */
  value: string;
}

export interface TransitionTokens {
  fast: TransitionToken;
  base: TransitionToken;
  slow: TransitionToken;
}

export interface DesignTokens {
  colors: ColorTokens;
  typography: TypographyTokens;
  spacing: SpacingTokens;
  transitions: TransitionTokens;
}

export const colors: ColorTokens = {
  ivory: '#F7F6F2',
  white: '#FFFFFF',
  charcoal: '#0A0A0A',
  charcoalDark: '#1A0A0A',
  charcoalMedium: '#2D1D1D',
  burgundy: '#58252D',
  burgundyLight: '#8B5A6E',
  burgundyDark: '#3D1F28',
  textPrimary: '#111111',
  textSecondary: '#4d4d4d',
  textTertiary: '#999999',
  borderLight: '#E0E0E0',
  borderDefault: '#BDBDBD',
  bgHover: '#F5F5F5',
};

const displayFont = ['"Playfair Display Variable"', '"Playfair Display"', 'Georgia', 'serif'] as const;
const bodyFont = ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'] as const;

export const typography: TypographyTokens = {
  fontFamily: {
    display: displayFont,
    body: bodyFont,
  },
  styles: {
    displayXl: {
      fontFamily: 'display',
      fontSize: '68px',
      lineHeight: '1.1',
      fontWeight: 500,
      letterSpacing: '-0.02em',
    },
    displayLg: {
      fontFamily: 'display',
      fontSize: '48px',
      lineHeight: '1.15',
      fontWeight: 500,
    },
    heading: {
      fontFamily: 'display',
      fontSize: '28px',
      lineHeight: '1.2',
      fontWeight: 500,
    },
    bodyGenerous: {
      fontFamily: 'body',
      fontSize: '15px',
      lineHeight: '1.75',
      fontWeight: 400,
    },
    body: {
      fontFamily: 'body',
      fontSize: '14px',
      lineHeight: '1.6',
      fontWeight: 400,
    },
    bodyLg: {
      fontFamily: 'body',
      fontSize: '16px',
      lineHeight: '1.7',
      fontWeight: 500,
    },
    detail: {
      fontFamily: 'body',
      fontSize: '13px',
      lineHeight: '1.6',
      fontWeight: 400,
      fontStyle: 'italic',
    },
    label: {
      fontFamily: 'body',
      fontSize: '11px',
      lineHeight: '1.5',
      fontWeight: 600,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    },
  },
  minFontSizePx: 11,
};

export const spacing: SpacingTokens = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '60px',
  '4xl': '80px',
};

const transition = (duration: string, easing = 'ease-out'): TransitionToken => ({
  duration,
  easing,
  value: `${duration} ${easing}`,
});

export const transitions: TransitionTokens = {
  fast: transition('150ms'),
  base: transition('250ms'),
  slow: transition('400ms'),
};

export const designTokens: DesignTokens = {
  colors,
  typography,
  spacing,
  transitions,
};

/* ------------------------------------------------------------------ */
/* Tailwind theme mappings (consumed by tailwind.config.ts)            */
/* ------------------------------------------------------------------ */

const kebab = (s: string): string => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Colors shaped for Tailwind: `bg-charcoal-dark`, `text-text-primary`, `border-border-light`… */
export const tailwindColors = {
  ivory: colors.ivory,
  white: colors.white,
  charcoal: {
    DEFAULT: colors.charcoal,
    dark: colors.charcoalDark,
    medium: colors.charcoalMedium,
  },
  burgundy: {
    DEFAULT: colors.burgundy,
    light: colors.burgundyLight,
    dark: colors.burgundyDark,
  },
  'text-primary': colors.textPrimary,
  'text-secondary': colors.textSecondary,
  'text-tertiary': colors.textTertiary,
  'border-light': colors.borderLight,
  'border-default': colors.borderDefault,
  'bg-hover': colors.bgHover,
};

export const tailwindFontFamily = {
  serif: [...typography.fontFamily.display],
  sans: [...typography.fontFamily.body],
  display: [...typography.fontFamily.display],
  body: [...typography.fontFamily.body],
};

type TailwindFontSize = [
  string,
  { lineHeight: string; fontWeight: string; letterSpacing?: string },
];

/** `text-display-xl`, `text-heading`, `text-label`, … */
export const tailwindFontSize: Record<string, TailwindFontSize> = Object.fromEntries(
  Object.entries(typography.styles).map(([name, style]) => {
    const opts: TailwindFontSize[1] = {
      lineHeight: style.lineHeight,
      fontWeight: String(style.fontWeight),
    };
    if (style.letterSpacing) opts.letterSpacing = style.letterSpacing;
    return [kebab(name), [style.fontSize, opts]];
  }),
);

/** `leading-display-xl`, `leading-body`, … */
export const tailwindLineHeight: Record<string, string> = Object.fromEntries(
  Object.entries(typography.styles).map(([name, style]) => [kebab(name), style.lineHeight]),
);

export const tailwindSpacing: Record<string, string> = { ...spacing };

/** `duration-fast`, `duration-base`, `duration-slow` */
export const tailwindTransitionDuration: Record<string, string> = {
  fast: transitions.fast.duration,
  base: transitions.base.duration,
  slow: transitions.slow.duration,
};

export default designTokens;
