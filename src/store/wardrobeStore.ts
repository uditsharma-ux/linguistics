import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createWardrobeStorage } from '../lib/wardrobe/persistence.js';
import type { GarmentCard, OutfitResult } from './atelierStore';

/** A garment the user has saved (via any outfit), deduplicated by id. */
export interface SavedGarment {
  id: string
  type: string
  name: string
  color: string // lower-cased, parsed from specifications ("Off-white · M" → "off-white")
  style: string // lower-cased outfit category it was saved under
  imageUrl?: string
  timesSaved: number
  firstSavedAt: string // ISO
  lastSavedAt: string // ISO
}

export interface OutfitHistoryEntry {
  outfitId: string
  title: string
  category: string
  garmentIds: string[]
  layered: boolean
  savedAt: string // ISO
}

export interface WardrobeStore {
  garments: Record<string, SavedGarment>
  history: OutfitHistoryEntry[]
  recordOutfit: (outfit: OutfitResult) => void
  forgetOutfit: (outfitId: string) => void
  clearWardrobe: () => void
}

export const WARDROBE_STORE_KEY = 'wardrobe-store';

const LAYER_NAME = /\b(jacket|coat|blazer|cardigan|overshirt|vest|parka|trench|sweater|knit)\b/i;

export function parseColor(specifications: string): string {
  return (specifications.split('·')[0] ?? '').trim().toLowerCase();
}

export function isLayerPiece(g: Pick<GarmentCard, 'type' | 'name'>): boolean {
  const type = g.type.toLowerCase();
  if (type.includes('base')) return false;
  return /layer|outer/.test(type) || LAYER_NAME.test(g.name);
}

const toISO = (d: Date | string | undefined): string => {
  const date = d ? new Date(d) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
};

export const useWardrobeStore = create<WardrobeStore>()(
  persist(
    (set) => ({
      garments: {},
      history: [],

      recordOutfit: (outfit) =>
        set((state) => {
          if (state.history.some((h) => h.outfitId === outfit.id)) return state; // idempotent
          const savedAt = toISO(outfit.createdAt);
          const garments = { ...state.garments };
          const ids: string[] = [];
          for (const g of outfit.garments) {
            ids.push(g.id);
            const prev = garments[g.id];
            garments[g.id] = {
              id: g.id,
              type: g.type,
              name: g.name,
              color: parseColor(g.specifications),
              style: outfit.category.toLowerCase(),
              imageUrl: g.imageUrl ?? prev?.imageUrl,
              timesSaved: (prev?.timesSaved ?? 0) + 1,
              firstSavedAt: prev?.firstSavedAt ?? savedAt,
              lastSavedAt: savedAt,
            };
          }
          const entry: OutfitHistoryEntry = {
            outfitId: outfit.id,
            title: outfit.title,
            category: outfit.category,
            garmentIds: ids,
            layered: outfit.garments.some(isLayerPiece),
            savedAt,
          };
          return { garments, history: [entry, ...state.history] };
        }),

      forgetOutfit: (outfitId) =>
        set((state) => {
          const entry = state.history.find((h) => h.outfitId === outfitId);
          if (!entry) return state;
          const garments = { ...state.garments };
          for (const id of entry.garmentIds) {
            const g = garments[id];
            if (!g) continue;
            if (g.timesSaved <= 1) delete garments[id];
            else garments[id] = { ...g, timesSaved: g.timesSaved - 1 };
          }
          return { garments, history: state.history.filter((h) => h.outfitId !== outfitId) };
        }),

      clearWardrobe: () => set({ garments: {}, history: [] }),
    }),
    {
      name: WARDROBE_STORE_KEY,
      storage: createJSONStorage(createWardrobeStorage),
      partialize: (state) => ({ garments: state.garments, history: state.history }),
    },
  ),
);
