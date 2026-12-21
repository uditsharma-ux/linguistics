import { describe, expect, it } from 'vitest';
import {
  buildWardrobeProfile,
  describeWardrobe,
  rankByWardrobe,
  scoreGarment,
} from '../../../src/lib/recommendation/personalization';
import type { OutfitHistoryEntry, SavedGarment } from '../../../src/store/wardrobeStore';
import type { GarmentCard } from '../../../src/store/atelierStore';

const sg = (id: string, color: string, timesSaved = 1): SavedGarment => ({
  id, type: 'Layer', name: id, color, style: 's', timesSaved, firstSavedAt: '', lastSavedAt: '',
});
const entry = (id: string, layered: boolean): OutfitHistoryEntry => ({
  outfitId: id, title: id, category: 'c', garmentIds: [], layered, savedAt: '',
});
const card = (id: string, spec: string): GarmentCard => ({ id, type: 'Layer', name: id, specifications: spec, why: '' });

const garments = Object.fromEntries(
  [
    ...['b1', 'b2', 'b3', 'b4', 'b5'].map((i) => sg(i, 'burgundy')),
    ...['n1', 'n2', 'n3'].map((i) => sg(i, 'charcoal')),
  ].map((x) => [x.id, x]),
);

describe('personalization', () => {
  const profile = buildWardrobeProfile({ garments, history: [entry('1', true), entry('2', true), entry('3', false)] });

  it('summarises colors, neutrals and layering', () => {
    expect(profile.accentColors[0]).toEqual({ color: 'burgundy', count: 5 });
    expect(profile.neutralCount).toBe(3);
    expect(profile.prefersLayering).toBe(true);
    expect(describeWardrobe(profile)).toBe('User has 5 burgundy pieces, 3 neutral bases, prefers layering');
  });

  it('returns empty description and neutral ranking for an empty wardrobe', () => {
    const empty = buildWardrobeProfile({ garments: {}, history: [] });
    expect(describeWardrobe(empty)).toBe('');
    const list = [card('a', 'Blue · M'), card('b', 'Red · M')];
    expect(rankByWardrobe(list, empty)).toBe(list);
  });

  it('weights owned pieces and familiar colors higher, stably', () => {
    expect(scoreGarment(card('b1', 'Burgundy · M'), profile)).toBeGreaterThan(scoreGarment(card('new', 'Green · M'), profile));
    const ranked = rankByWardrobe([card('x', 'Green · M'), card('y', 'Burgundy · M'), card('z', 'Blue · M')], profile);
    expect(ranked.map((g) => g.id)).toEqual(['y', 'x', 'z']);
  });

  it('does not claim layering preference from a single outfit', () => {
    expect(buildWardrobeProfile({ garments, history: [entry('1', true)] }).prefersLayering).toBe(false);
  });
});
