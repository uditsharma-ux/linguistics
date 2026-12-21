import type { Aesthetic, Fit, Occasion, Silhouette, Tone } from './types';

const inrFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** ₹12,000 — Indian digit grouping. */
export const inr = (amount: number): string => `₹${inrFormat.format(Math.round(amount))}`;

export const TONE_LABEL: Record<Tone, string> = {
  ivory: 'Ivory',
  sand: 'Sand',
  noir: 'Noir',
  burgundy: 'Burgundy',
  indigo: 'Indigo',
};

/** Swatch colours sampled from the photography (not decoration). */
export const TONE_HEX: Record<Tone, string> = {
  ivory: '#EFE8DA',
  sand: '#C9B79C',
  noir: '#1B1B1B',
  burgundy: '#58252D',
  indigo: '#232F4B',
};

export const SILHOUETTE_LABEL: Record<Silhouette, string> = {
  tailored: 'Tailored',
  fluid: 'Fluid',
  voluminous: 'Voluminous',
};

export const SILHOUETTE_HINT: Record<Silhouette, string> = {
  tailored: 'Structured, clean lines',
  fluid: 'Draped, skims the body',
  voluminous: 'Wide, oversized, roomy',
};

export const FIT_LABEL: Record<Fit, string> = { relaxed: 'Relaxed', regular: 'Regular', fitted: 'Fitted' };

export const OCCASION_LABEL: Record<Occasion, string> = {
  work: 'Work',
  evening: 'Evening',
  weekend: 'Weekend',
  travel: 'Travel',
  celebration: 'Celebration',
};

export const AESTHETIC_LABEL: Record<Aesthetic, string> = {
  'quiet-luxury': 'Quiet luxury',
  minimal: 'Minimal',
  classic: 'Classic',
  edgy: 'Edgy',
  romantic: 'Romantic',
};

/** "ivory, noir and burgundy" */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
