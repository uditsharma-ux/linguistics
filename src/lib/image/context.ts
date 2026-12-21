import type { ImageAnalysis, StyleContext } from '../../types/ai';

/** Folds what the image revealed (palette, style direction) into the styling context. */
export function contextFromAnalysis(analysis: ImageAnalysis): StyleContext {
  const { context } = analysis;
  const colorPreferences = [...new Set([...context.colorPreferences, ...analysis.colors])];
  return {
    ...context,
    mood: context.mood ?? (analysis.styleInsights || null),
    colorPreferences,
    summary:
      context.summary ||
      analysis.garments.map((g) => g.name).slice(0, 3).join(' · '),
  };
}
