/**
 * Shared motion tokens (Phase 5). Single source of truth for animation timing
 * so every interaction transition is exactly 150ms (matches `duration-fast`
 * in designTokensRefined.ts) and entrances share one curve.
 */

/** Interaction (hover / focus / route) duration, seconds. = 150ms. */
export const FAST_S = 0.15;
/** Interaction duration, milliseconds. */
export const FAST_MS = 150;
/** Entrance (fade / scale / rise) duration, seconds. */
export const ENTRANCE_S = 0.5;
/** Card hover lift in px (Tailwind `-translate-y-1` = 4px). */
export const CARD_LIFT_PX = 4;

export const FAST_TRANSITION = { duration: FAST_S, ease: 'easeOut' } as const;
export const ENTRANCE_TRANSITION = { duration: ENTRANCE_S, ease: 'easeOut' } as const;

export type RevealVariant = 'fade' | 'scale' | 'rise';

/** Hidden (pre-entrance) state per variant. All resolve to opacity 1 / scale 1 / y 0. */
export const REVEAL_HIDDEN: Record<RevealVariant, { opacity: number; scale?: number; y?: number }> = {
  fade: { opacity: 0 },
  scale: { opacity: 0, scale: 0.96 },
  rise: { opacity: 0, y: 20 },
};
export const REVEAL_SHOWN = { opacity: 1, scale: 1, y: 0 } as const;

/**
 * Tailwind class fragments (full literal strings so Tailwind's scanner keeps them).
 * Hover lift is 4px over 150ms; `motion-reduce` removes movement entirely.
 */
export const CARD_HOVER_CLASS =
  'transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0';
export const IMAGE_ZOOM_CLASS =
  'transition-[opacity,transform] duration-150 ease-out group-hover/image:scale-105 motion-reduce:transition-none motion-reduce:group-hover/image:scale-100';
export const FOCUS_HIGHLIGHT_CLASS =
  'transition-shadow duration-150 ease-out focus-within:ring-2 focus-within:ring-ivory focus-within:ring-offset-2 focus-within:ring-offset-charcoal motion-reduce:transition-none';
