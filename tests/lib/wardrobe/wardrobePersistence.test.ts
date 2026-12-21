// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createWardrobeStorage } from '../../../src/lib/wardrobe/persistence';
import {
  WARDROBE_STORE_KEY,
  useWardrobeStore,
  type SavedGarment,
} from '../../../src/store/wardrobeStore';
import { useAtelierStore, type GarmentCard, type OutfitResult } from '../../../src/store/atelierStore';

const g = (id: string, type: string, name: string, spec: string): GarmentCard => ({
  id, type, name, specifications: spec, why: '',
});
const outfit = (id: string, garments: GarmentCard[], createdAt = new Date('2026-12-01T10:00:00Z')): OutfitResult => ({
  id, category: 'Evening · Intimate · Autumn', title: `Look ${id}`, description: '', garments, rationale: '', createdAt,
});

beforeEach(async () => {
  localStorage.clear();
  useWardrobeStore.getState().clearWardrobe();
  useAtelierStore.setState({ outfitResults: [], selectedOutfitId: null });
});

describe('wardrobe storage adapter (no IndexedDB → localStorage fallback)', () => {
  it('round-trips values', async () => {
    const s = createWardrobeStorage();
    expect(await s.getItem('k')).toBeNull();
    await s.setItem('k', 'v');
    expect(await s.getItem('k')).toBe('v');
    expect(localStorage.getItem('k')).toBe('v');
    await s.removeItem('k');
    expect(await s.getItem('k')).toBeNull();
  });
});

describe('wardrobe store', () => {
  it('saves garments with id, type, color and style', () => {
    useWardrobeStore.getState().recordOutfit(
      outfit('o1', [g('a', 'Base Layer', 'Silk Tee', 'Off-white · M'), g('b', 'Layer', 'Wool Blazer', 'Burgundy · 40R')]),
    );
    const { garments, history } = useWardrobeStore.getState();
    expect(garments.a).toMatchObject({ type: 'Base Layer', color: 'off-white', style: 'evening · intimate · autumn', timesSaved: 1 });
    expect(garments.b.color).toBe('burgundy');
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ outfitId: 'o1', garmentIds: ['a', 'b'], layered: true });
  });

  it('is idempotent per outfit and counts repeat garments across outfits', () => {
    const s = useWardrobeStore.getState();
    const tee = g('a', 'Base Layer', 'Silk Tee', 'Off-white · M');
    s.recordOutfit(outfit('o1', [tee]));
    s.recordOutfit(outfit('o1', [tee]));
    s.recordOutfit(outfit('o2', [tee]));
    const st = useWardrobeStore.getState();
    expect(st.history).toHaveLength(2);
    expect(st.garments.a.timesSaved).toBe(2);
  });

  it('forgetOutfit decrements and removes orphaned garments', () => {
    const s = useWardrobeStore.getState();
    const tee = g('a', 'Base Layer', 'Silk Tee', 'Off-white · M');
    s.recordOutfit(outfit('o1', [tee, g('b', 'Bottom', 'Trouser', 'Black · 32')]));
    s.recordOutfit(outfit('o2', [tee]));
    useWardrobeStore.getState().forgetOutfit('o1');
    const st = useWardrobeStore.getState();
    expect(st.garments.a.timesSaved).toBe(1);
    expect(st.garments.b).toBeUndefined();
    expect(st.history.map((h) => h.outfitId)).toEqual(['o2']);
  });

  it('persists to storage under the wardrobe key', async () => {
    useWardrobeStore.getState().recordOutfit(outfit('o1', [g('a', 'Bottom', 'Trouser', 'Black · 32')]));
    await new Promise((r) => setTimeout(r, 10));
    const raw = JSON.parse(localStorage.getItem(WARDROBE_STORE_KEY) ?? 'null');
    expect(raw.state.garments.a.name).toBe('Trouser');
    expect(raw.state.history[0].outfitId).toBe('o1');
  });

  it('rehydrates from storage', async () => {
    const saved: SavedGarment = {
      id: 'x', type: 'Bottom', name: 'Skirt', color: 'burgundy', style: 'evening',
      timesSaved: 2, firstSavedAt: '2026-12-01T00:00:00.000Z', lastSavedAt: '2026-12-02T00:00:00.000Z',
    };
    localStorage.setItem(WARDROBE_STORE_KEY, JSON.stringify({ state: { garments: { x: saved }, history: [] }, version: 0 }));
    await useWardrobeStore.persist.rehydrate();
    expect(useWardrobeStore.getState().garments.x).toEqual(saved);
  });

  it('atelier store saves/deletes flow into the wardrobe', () => {
    useAtelierStore.getState().addOutfitResult(outfit('o1', [g('a', 'Bottom', 'Trouser', 'Black · 32')]));
    expect(useWardrobeStore.getState().garments.a).toBeDefined();
    useAtelierStore.getState().deleteOutfit('o1');
    expect(useWardrobeStore.getState().garments.a).toBeUndefined();
  });
});
