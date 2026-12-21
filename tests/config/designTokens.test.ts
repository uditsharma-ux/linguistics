import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import resolveConfig from 'tailwindcss/resolveConfig';
import tailwindConfig from '../../tailwind.config';
import {
  colors,
  designTokens,
  spacing,
  tailwindColors,
  tailwindFontSize,
  transitions,
  typography,
} from '../../src/config/designTokensRefined';

/* ---------- WCAG helpers ---------- */

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`Invalid hex color: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Hue (0–360) and saturation (0–1) in HSL space. */
function hueSat(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s, l };
}

/** Gold/metallic heuristic: saturated hue in the yellow-orange band (35°–60°). */
function isGoldLike(hex: string): boolean {
  const { h, s, l } = hueSat(hex);
  return h >= 35 && h <= 60 && s >= 0.35 && l > 0.25 && l < 0.9;
}

const px = (v: string): number => {
  const m = /^(\d+(?:\.\d+)?)px$/.exec(v);
  if (!m) throw new Error(`Expected px value, got ${v}`);
  return Number(m[1]);
};

/* ---------- Tests ---------- */

describe('WCAG helper sanity', () => {
  it('computes known contrast ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });

  it('flags the legacy gold values as gold-like', () => {
    expect(isGoldLike('#D4AF37')).toBe(true);
    expect(isGoldLike('#E8D4A8')).toBe(true);
    expect(isGoldLike('#C9A961')).toBe(true);
  });
});

describe('designTokens structure', () => {
  it('exposes all token categories', () => {
    expect(Object.keys(designTokens).sort()).toEqual(
      ['colors', 'spacing', 'transitions', 'typography'].sort(),
    );
  });

  it('defines every color verbatim from the brief', () => {
    expect(colors).toEqual({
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
    });
  });

  it('defines every typography style verbatim from the brief', () => {
    const s = typography.styles;
    expect(s.displayXl).toMatchObject({ fontFamily: 'display', fontSize: '68px', lineHeight: '1.1', fontWeight: 500, letterSpacing: '-0.02em' });
    expect(s.displayLg).toMatchObject({ fontFamily: 'display', fontSize: '48px', lineHeight: '1.15', fontWeight: 500 });
    expect(s.heading).toMatchObject({ fontFamily: 'display', fontSize: '28px', lineHeight: '1.2', fontWeight: 500 });
    expect(s.bodyGenerous).toMatchObject({ fontFamily: 'body', fontSize: '15px', lineHeight: '1.75', fontWeight: 400 });
    expect(s.body).toMatchObject({ fontFamily: 'body', fontSize: '14px', lineHeight: '1.6', fontWeight: 400 });
    expect(s.bodyLg).toMatchObject({ fontFamily: 'body', fontSize: '16px', lineHeight: '1.7', fontWeight: 500 });
    expect(s.detail).toMatchObject({ fontFamily: 'body', fontSize: '13px', lineHeight: '1.6', fontWeight: 400, fontStyle: 'italic' });
    expect(s.label).toMatchObject({ fontFamily: 'body', fontSize: '11px', lineHeight: '1.5', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' });
  });

  it('uses Playfair Display for display and Inter for body', () => {
    expect(typography.fontFamily.display[0]).toBe('"Playfair Display Variable"');
    expect(typography.fontFamily.display).toContain('serif');
    expect(typography.fontFamily.body[0]).toBe('"Inter Variable"');
    expect(typography.fontFamily.body).toContain('sans-serif');
  });

  it('defines spacing on the 8px system verbatim from the brief', () => {
    expect(spacing).toEqual({
      xs: '4px',
      sm: '8px',
      md: '16px',
      lg: '24px',
      xl: '32px',
      '2xl': '48px',
      '3xl': '60px',
      '4xl': '80px',
    });
    // Every step is a multiple of the 4px half-unit of the 8px base grid.
    for (const v of Object.values(spacing)) expect(px(v) % 4).toBe(0);
  });

  it('defines transitions verbatim from the brief', () => {
    expect(transitions.fast.value).toBe('150ms ease-out');
    expect(transitions.base.value).toBe('250ms ease-out');
    expect(transitions.slow.value).toBe('400ms ease-out');
  });
});

describe('accessibility: 11px minimum font size', () => {
  it('declares 11px as the minimum', () => {
    expect(typography.minFontSizePx).toBe(11);
  });

  it('label is exactly 11px', () => {
    expect(px(typography.styles.label.fontSize)).toBe(11);
  });

  it('no typography style is smaller than 11px', () => {
    for (const [name, style] of Object.entries(typography.styles)) {
      expect(px(style.fontSize), `${name} font size`).toBeGreaterThanOrEqual(11);
    }
  });

  it('no Tailwind fontSize (custom or default) resolves below 11px', () => {
    const resolved = resolveConfig(tailwindConfig);
    const sizes = resolved.theme.fontSize as Record<string, string | [string, unknown]>;
    for (const [key, val] of Object.entries(sizes)) {
      const size = Array.isArray(val) ? val[0] : val;
      const n = size.endsWith('rem') ? parseFloat(size) * 16 : px(size);
      expect(n, `text-${key}`).toBeGreaterThanOrEqual(11);
    }
  });
});

describe('palette: no gold / metallic accents', () => {
  const allHex = Object.values(colors);

  it('has no gold-like colors in the token set', () => {
    for (const hex of allHex) expect(isGoldLike(hex), hex).toBe(false);
  });

  it('has no gold/metallic token names', () => {
    const names = [...Object.keys(colors), ...Object.keys(tailwindColors)].join(' ');
    expect(names).not.toMatch(/gold|metal|bronze|brass|champagne|copper|silver/i);
  });

  it('has no gold colors in the resolved Tailwind custom colors', () => {
    const resolved = resolveConfig(tailwindConfig);
    const c = resolved.theme.colors as Record<string, unknown>;
    expect(c).not.toHaveProperty('gold');
    expect(c).not.toHaveProperty('gold-light');
  });

  it('source files contain no gold hex values', () => {
    const files = ['src/config/designTokensRefined.ts', 'tailwind.config.ts', 'src/index.css'];
    for (const f of files) {
      const src = readFileSync(resolve(__dirname, '../..', f), 'utf8');
      expect(src, f).not.toMatch(/#D4AF37|#E8D4A8|#C9A961/i);
      for (const hex of src.match(/#[0-9a-f]{6}\b/gi) ?? []) {
        expect(isGoldLike(hex), `${f}: ${hex}`).toBe(false);
      }
    }
  });
});

describe('accessibility: 4.5:1 text contrast (WCAG AA)', () => {
  const lightBackgrounds = { white: colors.white, ivory: colors.ivory, bgHover: colors.bgHover };
  const darkBackgrounds = {
    charcoal: colors.charcoal,
    charcoalDark: colors.charcoalDark,
    charcoalMedium: colors.charcoalMedium,
    burgundy: colors.burgundy,
    burgundyDark: colors.burgundyDark,
  };
  const textOnLight = {
    textPrimary: colors.textPrimary,
    textSecondary: colors.textSecondary,
    burgundy: colors.burgundy,
    burgundyLight: colors.burgundyLight,
    burgundyDark: colors.burgundyDark,
    charcoal: colors.charcoal,
  };
  const textOnDark = { ivory: colors.ivory, white: colors.white };

  for (const [tName, t] of Object.entries(textOnLight)) {
    for (const [bName, b] of Object.entries(lightBackgrounds)) {
      it(`${tName} on ${bName} >= 4.5:1`, () => {
        expect(contrastRatio(t, b)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  for (const [tName, t] of Object.entries(textOnDark)) {
    for (const [bName, b] of Object.entries(darkBackgrounds)) {
      it(`${tName} on ${bName} >= 4.5:1`, () => {
        expect(contrastRatio(t, b)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it('textTertiary is documented as NOT meeting 4.5:1 (disabled/placeholder use only)', () => {
    // Guards against anyone treating tertiary as body-text safe.
    expect(contrastRatio(colors.textTertiary, colors.white)).toBeLessThan(4.5);
  });
});

describe('tailwind.config.ts integration', () => {
  const resolved = resolveConfig(tailwindConfig);
  const theme = resolved.theme as unknown as Record<string, Record<string, unknown>>;

  it('maps colors from refined tokens', () => {
    expect(theme.colors.ivory).toBe('#F7F6F2');
    expect(theme.colors.charcoal).toMatchObject({ DEFAULT: '#0A0A0A', dark: '#1A0A0A', medium: '#2D1D1D' });
    expect(theme.colors.burgundy).toMatchObject({ DEFAULT: '#58252D', light: '#8B5A6E', dark: '#3D1F28' });
    expect(theme.colors['text-primary']).toBe('#111111');
    expect(theme.colors['border-light']).toBe('#E0E0E0');
    expect(theme.colors['bg-hover']).toBe('#F5F5F5');
  });

  it('maps typography to fontSize and lineHeight', () => {
    expect(theme.fontSize['display-xl']).toEqual(tailwindFontSize['display-xl']);
    expect(theme.fontSize.label).toEqual([
      '11px',
      { lineHeight: '1.5', fontWeight: '600', letterSpacing: '0.08em' },
    ]);
    expect(theme.lineHeight['body-generous']).toBe('1.75');
    expect(theme.fontFamily.serif).toEqual([...typography.fontFamily.display]);
    expect(theme.fontFamily.sans).toEqual([...typography.fontFamily.body]);
  });

  it('maps spacing tokens while keeping Tailwind defaults', () => {
    for (const [k, v] of Object.entries(spacing)) expect(theme.spacing[k]).toBe(v);
    expect(theme.spacing['4']).toBe('1rem');
  });

  it('maps transition durations', () => {
    expect(theme.transitionDuration.fast).toBe('150ms');
    expect(theme.transitionDuration.base).toBe('250ms');
    expect(theme.transitionDuration.slow).toBe('400ms');
  });
});

describe('src/index.css globals', () => {
  const css = readFileSync(resolve(__dirname, '../../src/index.css'), 'utf8');

  it('respects prefers-reduced-motion', () => {
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
    expect(css).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
    expect(css).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
  });

  it('defines a 6px burgundy scrollbar', () => {
    expect(css).toMatch(/::-webkit-scrollbar\s*{[^}]*width:\s*6px/);
    expect(css).toMatch(/::-webkit-scrollbar-thumb\s*{[^}]*var\(--color-burgundy\)/);
    expect(css).toContain('--color-burgundy: #58252D');
  });

  it('includes box-sizing reset', () => {
    expect(css).toMatch(/box-sizing:\s*border-box/);
  });

  it('CSS custom properties mirror token values', () => {
    expect(css).toContain(`--transition-fast: ${transitions.fast.value}`);
    expect(css).toContain(`--transition-base: ${transitions.base.value}`);
    expect(css).toContain(`--transition-slow: ${transitions.slow.value}`);
    for (const [k, v] of Object.entries(spacing)) expect(css).toContain(`--space-${k}: ${v}`);
  });
});
