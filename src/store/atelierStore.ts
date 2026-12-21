import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useWardrobeStore } from './wardrobeStore';
import type { AtelierTab } from '../components/layout/atelierTabs';
import type { StyleContext } from '../types/ai';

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
  /** Id of the uploaded image this outfit was generated from, if any. */
  sourceImageId?: string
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
  status: 'uploaded' | 'analyzing' | 'analyzed' | 'failed'
  timestamp: Date
  /** Outfit recommendation generated from this image, once analysis succeeds. */
  outfitId?: string
}

/** Last AI failure, shown in the conversation with an optional retry. */
export interface AIErrorState {
  code: string
  message: string
  retryable: boolean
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
  updateImage: (imageId: string, patch: Partial<Omit<UploadedImage, 'id'>>) => void

  // Conversation
  conversationMessages: ConversationMessage[]
  addMessage: (message: ConversationMessage) => void
  clearConversation: () => void

  // AI state: accumulated style context, in-flight request count, last error
  styleContext: StyleContext | null
  setStyleContext: (context: StyleContext | null) => void
  pendingRequests: number
  beginRequest: () => void
  endRequest: () => void
  aiError: AIErrorState | null
  setAiError: (error: AIErrorState | null) => void
}

/** The slice of state written to localStorage (selectedOutfitId is session-only). */
export type PersistedAtelierState = Pick<
  AtelierStore,
  'activeTab' | 'outfitResults' | 'conversationMessages' | 'styleContext'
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
      addOutfitResult: (outfit) => {
        set((state) => ({ outfitResults: [...state.outfitResults, outfit] }));
        useWardrobeStore.getState().recordOutfit(outfit);
      },
      deleteOutfit: (id) => {
        useWardrobeStore.getState().forgetOutfit(id);
        set((state) => ({
          outfitResults: state.outfitResults.filter((o) => o.id !== id),
          selectedOutfitId: state.selectedOutfitId === id ? null : state.selectedOutfitId,
        }));
      },
      selectedOutfitId: null,
      setSelectedOutfitId: (id) => set({ selectedOutfitId: id }),

      uploadedImages: [],
      addImage: (image) =>
        set((state) => ({ uploadedImages: [...state.uploadedImages, image] })),
      removeImage: (imageId) =>
        set((state) => ({
          uploadedImages: state.uploadedImages.filter((i) => i.id !== imageId),
        })),

      updateImage: (imageId, patch) =>
        set((state) => ({
          uploadedImages: state.uploadedImages.map((i) =>
            i.id === imageId ? { ...i, ...patch } : i,
          ),
        })),

      conversationMessages: [],
      addMessage: (message) =>
        set((state) => ({
          conversationMessages: [...state.conversationMessages, message],
        })),
      clearConversation: () => set({ conversationMessages: [], styleContext: null }),

      styleContext: null,
      setStyleContext: (context) => set({ styleContext: context }),
      pendingRequests: 0,
      beginRequest: () => set((state) => ({ pendingRequests: state.pendingRequests + 1 })),
      endRequest: () => set((state) => ({ pendingRequests: Math.max(0, state.pendingRequests - 1) })),
      aiError: null,
      setAiError: (error) => set({ aiError: error }),
    }),
    {
      name: ATELIER_STORE_KEY,
      storage: createJSONStorage(() => localStorage, { reviver: reviveDates }),
      partialize: (state): PersistedAtelierState => ({
        activeTab: state.activeTab,
        outfitResults: state.outfitResults,
        conversationMessages: state.conversationMessages,
        styleContext: state.styleContext,
      }),
    },
  ),
);
