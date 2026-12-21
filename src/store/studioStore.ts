/**
 * Studio state: the user's Style DNA, locks, saved looks, uploaded garments and
 * conversation. Only user-entered data is persisted; recommendations are derived
 * from it by the deterministic engine on load, so they can never go stale.
 */
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { CATALOG } from '../lib/styledna/catalog';
import { buildLook, composeLooks, swapGarment, type Constraints } from '../lib/styledna/compose';
import { diffLooks, type LooksDiff } from '../lib/styledna/diff';
import type { Understood } from '../lib/styledna/intent';
import { buildWardrobeProfile, type WardrobeProfile } from '../lib/recommendation/personalization';
import {
  DEFAULT_DNA,
  type ComposeResult,
  type Garment,
  type Look,
  type LookSource,
  type StyleDNA,
} from '../lib/styledna/types';
import { useWardrobeStore } from './wardrobeStore';

export type MessageSource = 'user' | 'rules' | 'claude' | 'system';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  source: MessageSource;
  content: string;
  understood?: Understood[];
  /** Follow-up prompts the user can tap. */
  chips?: string[];
  timestamp: string;
}

export interface SavedLook {
  id: string;
  name: string;
  itemIds: string[];
  /** Snapshots of owned garments, so a saved look survives deleting the upload. */
  owned: Garment[];
  source: LookSource;
  score: number;
  totalInr: number;
  dna: StyleDNA;
  aiRationale?: string;
  aiWhy?: Record<string, string>;
  savedAt: string;
}

export const MAX_OWNED = 8;
const MAX_MESSAGES = 40;

interface ActiveMeta {
  itemIds: string[];
  source: LookSource;
  title?: string;
  aiRationale?: string;
  aiWhy?: Record<string, string>;
}

export interface StudioState {
  /* persisted */
  dna: StyleDNA;
  /** False while the sample profile is untouched. */
  dnaTouched: boolean;
  locks: string[];
  owned: Garment[];
  savedLooks: SavedLook[];
  messages: ChatMessage[];
  activeMeta: ActiveMeta | null;

  /* derived (rebuilt on load) */
  looks: Look[];
  candidateCount: number;
  empty: ComposeResult['empty'];
  activeLook: Look | null;

  /* session only */
  diff: LooksDiff | null;
  diffNonce: number;
  compare: [string, string] | null;
  ai: { checked: boolean; available: boolean };
  pending: boolean;
  notice: string | null;

  /* actions */
  setDna: (patch: Partial<StyleDNA>) => void;
  resetDna: () => void;
  setLocks: (ids: string[]) => void;
  toggleLock: (garmentId: string) => void;
  setActiveLook: (look: Look | null) => void;
  swapItem: (garmentId: string, replacement: Garment) => boolean;
  saveLook: (name: string) => SavedLook | null;
  deleteSaved: (id: string) => void;
  loadSaved: (id: string) => void;
  addOwned: (piece: Garment) => boolean;
  removeOwned: (id: string) => void;
  addMessage: (m: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  clearChat: () => void;
  setCompare: (pair: [string, string] | null) => void;
  setAi: (available: boolean) => void;
  setPending: (p: boolean) => void;
  setNotice: (n: string | null) => void;
  recompose: (opts?: { keepActive?: boolean }) => void;
}

/* ------------------------------------------------------------ storage */

let reportStorageFailure: () => void = () => {};

/** localStorage that never throws (private mode, quota) and reports failure once. */
const safeStorage: StateStorage = {
  getItem: (k) => {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  setItem: (k, v) => {
    try { localStorage.setItem(k, v); } catch { reportStorageFailure(); }
  },
  removeItem: (k) => {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  },
};

export const STUDIO_STORE_KEY = 'linguistics-studio-v1';

/* ------------------------------------------------------------ helpers */

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export function memoryProfile(): WardrobeProfile {
  const { garments, history } = useWardrobeStore.getState();
  return buildWardrobeProfile({ garments, history });
}

const resolve = (ids: string[], owned: Garment[]): Garment[] | null => {
  const pool = new Map<string, Garment>([...CATALOG, ...owned].map((g) => [g.id, g]));
  const out = ids.map((id) => pool.get(id));
  return out.every(Boolean) ? (out as Garment[]) : null;
};

function derive(s: Pick<StudioState, 'dna' | 'locks' | 'owned' | 'activeMeta'>, keepActive: Look | null = null) {
  const memory = memoryProfile();
  const result = composeLooks({ dna: s.dna, owned: s.owned, locks: s.locks, memory, limit: 3 });
  let activeLook: Look | null = keepActive;
  if (!activeLook && s.activeMeta) {
    const gs = resolve(s.activeMeta.itemIds, s.owned);
    if (gs) {
      activeLook = buildLook(gs, { dna: s.dna, locks: s.locks, memory }, s.activeMeta.source, {
        aiWhy: s.activeMeta.aiWhy,
        aiRationale: s.activeMeta.aiRationale,
        title: s.activeMeta.title,
      });
    }
  }
  if (!activeLook) activeLook = result.looks[0] ?? null;
  return { looks: result.looks, candidateCount: result.candidateCount, empty: result.empty, activeLook };
}

const metaOf = (l: Look | null): ActiveMeta | null =>
  l
    ? {
        itemIds: l.items.map((i) => i.garment.id),
        source: l.source,
        title: l.title,
        aiRationale: l.aiRationale,
        aiWhy: l.source === 'claude' ? Object.fromEntries(l.items.filter((i) => i.aiWhy).map((i) => [i.garment.id, i.aiWhy!])) : undefined,
      }
    : null;

/** Adapts a look to the wardrobe store's shape so saved looks feed the memory factor. */
function recordInWardrobe(look: SavedLook, items: Garment[]): void {
  useWardrobeStore.getState().recordOutfit({
    id: look.id,
    category: look.name,
    title: look.name,
    description: '',
    rationale: '',
    createdAt: new Date(look.savedAt),
    garments: items.map((g) => ({
      id: g.id,
      type: g.slot === 'layer' ? 'Layer' : g.slot,
      name: g.name,
      specifications: `${g.colorName} · ${g.material}`,
      why: '',
      imageUrl: g.image,
    })),
  });
}

/* -------------------------------------------------------------- store */

export const useStudioStore = create<StudioState>()(
  persist(
    (set, get) => ({
      dna: DEFAULT_DNA,
      dnaTouched: false,
      locks: [],
      owned: [],
      savedLooks: [],
      messages: [],
      activeMeta: null,

      looks: [],
      candidateCount: 0,
      empty: null,
      activeLook: null,

      diff: null,
      diffNonce: 0,
      compare: null,
      ai: { checked: false, available: false },
      pending: false,
      notice: null,

      recompose: (opts) => {
        const s = get();
        const keep = opts?.keepActive ? s.activeLook : null;
        set({ ...derive(s, keep), activeMeta: keep ? s.activeMeta : null });
        if (!opts?.keepActive) set((st) => ({ activeMeta: metaOf(st.activeLook) }));
      },

      setDna: (patch) => {
        const s = get();
        const prev = { looks: s.looks, candidateCount: s.candidateCount };
        const dna = { ...s.dna, ...patch };
        const next = derive({ ...s, dna, activeMeta: null });
        set({
          dna,
          dnaTouched: true,
          ...next,
          activeMeta: metaOf(next.activeLook),
          diff: diffLooks(prev, next),
          diffNonce: s.diffNonce + 1,
        });
      },

      resetDna: () => {
        const s = get();
        const prev = { looks: s.looks, candidateCount: s.candidateCount };
        const next = derive({ ...s, dna: DEFAULT_DNA, activeMeta: null });
        set({
          dna: DEFAULT_DNA,
          dnaTouched: false,
          ...next,
          activeMeta: metaOf(next.activeLook),
          diff: diffLooks(prev, next),
          diffNonce: s.diffNonce + 1,
        });
      },

      setLocks: (ids) => {
        const s = get();
        const locks = [...new Set(ids)];
        const memory = memoryProfile();
        const result = composeLooks({ dna: s.dna, owned: s.owned, locks, memory, limit: 3 });
        const active = s.activeLook
          ? buildLook(s.activeLook.items.map((i) => i.garment), { dna: s.dna, locks, memory }, s.activeLook.source, {
              aiWhy: Object.fromEntries(s.activeLook.items.filter((i) => i.aiWhy).map((i) => [i.garment.id, i.aiWhy!])),
              aiRationale: s.activeLook.aiRationale,
              title: s.activeLook.title,
            })
          : result.looks[0] ?? null;
        set({ locks, looks: result.looks, candidateCount: result.candidateCount, empty: result.empty, activeLook: active });
      },

      toggleLock: (garmentId) => {
        const { locks } = get();
        get().setLocks(locks.includes(garmentId) ? locks.filter((x) => x !== garmentId) : [...locks, garmentId]);
      },

      setActiveLook: (look) => set({ activeLook: look, activeMeta: metaOf(look) }),

      swapItem: (garmentId, replacement) => {
        const s = get();
        if (!s.activeLook) return false;
        const next = swapGarment(s.activeLook, garmentId, replacement, { dna: s.dna, locks: s.locks, memory: memoryProfile() });
        if (!next) return false;
        set({ activeLook: next, activeMeta: metaOf(next) });
        return true;
      },

      saveLook: (name) => {
        const s = get();
        const look = s.activeLook;
        if (!look) return null;
        const clean = name.trim().slice(0, 60) || look.title;
        const items = look.items.map((i) => i.garment);
        const saved: SavedLook = {
          id: newId(),
          name: clean,
          itemIds: items.map((g) => g.id),
          owned: items.filter((g) => g.owned),
          source: look.source,
          score: look.score,
          totalInr: look.totalInr,
          dna: s.dna,
          aiRationale: look.aiRationale,
          aiWhy: metaOf(look)?.aiWhy,
          savedAt: new Date().toISOString(),
        };
        set({ savedLooks: [saved, ...s.savedLooks] });
        recordInWardrobe(saved, items);
        // Saved looks feed the "your saved looks" factor, so rankings may move.
        get().recompose({ keepActive: true });
        return saved;
      },

      deleteSaved: (id) => {
        useWardrobeStore.getState().forgetOutfit(id);
        const cmp = get().compare;
        set((s) => ({
          savedLooks: s.savedLooks.filter((l) => l.id !== id),
          compare: cmp && cmp.includes(`saved:${id}`) ? null : cmp,
        }));
        get().recompose({ keepActive: true });
      },

      loadSaved: (id) => {
        const s = get();
        const saved = s.savedLooks.find((l) => l.id === id);
        if (!saved) return;
        const pool = [...s.owned, ...saved.owned];
        const gs = resolve(saved.itemIds, pool);
        if (!gs) {
          set({ notice: 'Some pieces in that look are no longer available.' });
          return;
        }
        const look = buildLook(gs, { dna: s.dna, locks: s.locks, memory: memoryProfile() }, saved.source, {
          aiWhy: saved.aiWhy,
          aiRationale: saved.aiRationale,
          title: saved.name,
        });
        set({ activeLook: look, activeMeta: metaOf(look) });
      },

      addOwned: (piece) => {
        const s = get();
        if (s.owned.length >= MAX_OWNED) {
          set({ notice: `You can add up to ${MAX_OWNED} of your own pieces. Remove one to add another.` });
          return false;
        }
        set({ owned: [...s.owned, piece] });
        get().recompose({ keepActive: true });
        return true;
      },

      removeOwned: (id) => {
        const s = get();
        const usedNow = s.activeLook?.items.some((i) => i.garment.id === id);
        set({ owned: s.owned.filter((g) => g.id !== id), locks: s.locks.filter((x) => x !== id) });
        get().recompose({ keepActive: !usedNow });
      },

      addMessage: (m) =>
        set((s) => ({
          messages: [...s.messages, { ...m, id: newId(), timestamp: new Date().toISOString() }].slice(-MAX_MESSAGES),
        })),
      clearChat: () => set({ messages: [] }),
      setCompare: (pair) => set({ compare: pair }),
      setAi: (available) => set({ ai: { checked: true, available } }),
      setPending: (pending) => set({ pending }),
      setNotice: (notice) => set({ notice }),
    }),
    {
      name: STUDIO_STORE_KEY,
      storage: createJSONStorage(() => safeStorage),
      version: 1,
      partialize: (s) => ({
        dna: s.dna,
        dnaTouched: s.dnaTouched,
        locks: s.locks,
        owned: s.owned,
        savedLooks: s.savedLooks,
        messages: s.messages,
        activeMeta: s.activeMeta,
      }),
      // Rebuild everything derived from the persisted, user-entered state.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<StudioState>;
        const base = { ...current, ...p };
        const dna: StyleDNA = { ...DEFAULT_DNA, ...(p.dna ?? {}) };
        const merged = { ...base, dna, locks: p.locks ?? [], owned: p.owned ?? [], activeMeta: p.activeMeta ?? null };
        return { ...merged, ...derive(merged) };
      },
    },
  ),
);

reportStorageFailure = (): void => {
  if (!useStudioStore.getState().notice) {
    useStudioStore.setState({ notice: 'Your browser blocked saving. Your changes will be lost when you close this tab.' });
  }
};

/** Constraints are one-shot, so they live outside persisted state. */
export type { Constraints };
