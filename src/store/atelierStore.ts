import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AtelierTab } from '../components/layout/atelierTabs';

export type { AtelierTab };

export interface GarmentCard {
  id: string
  type: string // "Base Layer", "Layer", "Bottom", etc.
  name: string
  specifications: string // "Off-white · M" or similar
  why: string // Editorial explanation
  imageUrl?: string
  alternatives?: GarmentCard[]
}

export interface OutfitResult {
  id: string
  category: string // "Evening · Intimate · Autumn" or similar
  title: string // "Grounded Elegance"
  description: string
  garments: GarmentCard[]
  rationale: string // "Why this works together"
  createdAt?: Date
}

export interface ConversationMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  contextBox?: string // Optional highlighted context
  timestamp: Date
}

export interface UploadedImage {
  id: string
  name: string
  url: string // base64 data URL (Phase 4 swaps in a file-service URL)
  status: 'uploaded'
  timestamp: Date
}

export interface AtelierStore {
  // Tab State
  activeTab: AtelierTab
  setActiveTab: (tab: AtelierTab) => void

  // Outfit Results
  outfitResults: OutfitResult[]
  addOutfitResult: (outfit: OutfitResult) => void
  deleteOutfit: (id: string) => void
  selectedOutfitId: string | null
  setSelectedOutfitId: (id: string | null) => void

  // Uploaded reference images (session-only: base64 would blow the localStorage quota)
  uploadedImages: UploadedImage[]
  addImage: (image: UploadedImage) => void
  removeImage: (imageId: string) => void

  // Conversation
  conversationMessages: ConversationMessage[]
  addMessage: (message: ConversationMessage) => void
  clearConversation: () => void
}

/** The slice of state written to localStorage (selectedOutfitId is session-only). */
export type PersistedAtelierState = Pick<
  AtelierStore,
  'activeTab' | 'outfitResults' | 'conversationMessages'
>;

export const ATELIER_STORE_KEY = 'atelier-store';

/** Date fields that JSON turns into strings; revived back to Date on rehydrate. */
const DATE_KEYS = new Set(['timestamp', 'createdAt']);

const reviveDates = (key: string, value: unknown): unknown =>
  DATE_KEYS.has(key) && typeof value === 'string' ? new Date(value) : value;

export const useAtelierStore = create<AtelierStore>()(
  persist(
    (set) => ({
      activeTab: 'stylist',
      setActiveTab: (tab) => set({ activeTab: tab }),

      outfitResults: [],
      addOutfitResult: (outfit) =>
        set((state) => ({ outfitResults: [...state.outfitResults, outfit] })),
      deleteOutfit: (id) =>
        set((state) => ({
          outfitResults: state.outfitResults.filter((o) => o.id !== id),
          selectedOutfitId: state.selectedOutfitId === id ? null : state.selectedOutfitId,
        })),
      selectedOutfitId: null,
      setSelectedOutfitId: (id) => set({ selectedOutfitId: id }),

      uploadedImages: [],
      addImage: (image) =>
        set((state) => ({ uploadedImages: [...state.uploadedImages, image] })),
      removeImage: (imageId) =>
        set((state) => ({
          uploadedImages: state.uploadedImages.filter((i) => i.id !== imageId),
        })),

      conversationMessages: [],
      addMessage: (message) =>
        set((state) => ({
          conversationMessages: [...state.conversationMessages, message],
        })),
      clearConversation: () => set({ conversationMessages: [] }),
    }),
    {
      name: ATELIER_STORE_KEY,
      storage: createJSONStorage(() => localStorage, { reviver: reviveDates }),
      partialize: (state): PersistedAtelierState => ({
        activeTab: state.activeTab,
        outfitResults: state.outfitResults,
        conversationMessages: state.conversationMessages,
      }),
    },
  ),
);
