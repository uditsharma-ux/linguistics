/**
 * Wardrobe-aware personalization: summarises what the user has saved and uses
 * it to (a) re-rank candidate garments and (b) brief the AI stylist.
 */
import type { GarmentCard } from '../../store/atelierStore';
import { parseColor } from '../../store/wardrobeStore.js';
import type { OutfitHistoryEntry, SavedGarment } from '../../store/wardrobeStore';

export const NEUTRAL_COLORS: ReadonlySet<string> = new Set([
  'black', 'white', 'off-white', 'ivory', 'cream', 'ecru', 'beige', 'grey', 'gray',
  'charcoal', 'navy', 'camel', 'tan', 'taupe', 'stone', 'oatmeal',
]);

export interface WardrobeProfile {
  totalPieces: number
  totalOutfits: number
  colorCounts: Record<string, number>
  neutralCount: number
  /** Non-neutral colors, most frequent first. */
  accentColors: { color: string; count: number }[]
  /** id → times saved, for "pieces the user already owns". */
  savedCounts: Record<string, number>
  layeredOutfits: number
  prefersLayering: boolean
}

export function buildWardrobeProfile(data: {
  garments: Record<string, SavedGarment>
  history: OutfitHistoryEntry[]
}): WardrobeProfile {
  const pieces = Object.values(data.garments);
  const colorCounts: Record<string, number> = {};
  const savedCounts: Record<string, number> = {};
  let neutralCount = 0;
  for (const g of pieces) {
    if (g.color) colorCounts[g.color] = (colorCounts[g.color] ?? 0) + 1;
    if (NEUTRAL_COLORS.has(g.color)) neutralCount++;
    savedCounts[g.id] = g.timesSaved;
  }
  const accentColors = Object.entries(colorCounts)
    .filter(([c]) => !NEUTRAL_COLORS.has(c))
    .map(([color, count]) => ({ color, count }))
    .sort((a, b) => b.count - a.count || a.color.localeCompare(b.color));
  const layeredOutfits = data.history.filter((h) => h.layered).length;
  return {
    totalPieces: pieces.length,
    totalOutfits: data.history.length,
    colorCounts,
    neutralCount,
    accentColors,
    savedCounts,
    layeredOutfits,
    prefersLayering: data.history.length >= 2 && layeredOutfits / data.history.length >= 0.5,
  };
}

/** e.g. "User has 5 burgundy pieces, 3 neutral bases, prefers layering". Empty when nothing is saved. */
export function describeWardrobe(profile: WardrobeProfile): string {
  if (profile.totalPieces === 0) return '';
  const parts: string[] = [];
  for (const { color, count } of profile.accentColors.slice(0, 2)) {
    parts.push(`${count} ${color} ${count === 1 ? 'piece' : 'pieces'}`);
  }
  if (profile.neutralCount > 0) {
    parts.push(`${profile.neutralCount} neutral ${profile.neutralCount === 1 ? 'base' : 'bases'}`);
  }
  if (profile.prefersLayering) parts.push('prefers layering');
  return parts.length ? `User has ${parts.join(', ')}` : `User has ${profile.totalPieces} saved pieces`;
}

/** Higher = a better fit for the user's wardrobe. Baseline is 1. */
export function scoreGarment(garment: GarmentCard, profile: WardrobeProfile): number {
  if (profile.totalPieces === 0) return 1;
  const color = parseColor(garment.specifications);
  const colorShare = (profile.colorCounts[color] ?? 0) / profile.totalPieces; // 0..1
  const owned = Math.min(profile.savedCounts[garment.id] ?? 0, 3) / 3; // 0..1
  return 1 + colorShare + 0.75 * owned;
}

/** Stable re-rank of candidates, best wardrobe fit first. No profile data → unchanged order. */
export function rankByWardrobe(candidates: GarmentCard[], profile: WardrobeProfile): GarmentCard[] {
  if (profile.totalPieces === 0) return candidates;
  return candidates
    .map((g, i) => ({ g, i, s: scoreGarment(g, profile) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.g);
}
