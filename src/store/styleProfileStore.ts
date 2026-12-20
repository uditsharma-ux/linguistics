import { create } from 'zustand';

export interface StyleProfile {
  userId: string;
  aesthetic: string[];
  occasions: string[];
  budget: 'budget-friendly' | 'mid-range' | 'premium' | 'luxury';
  sizes: {
    top?: string;
    bottom?: string;
    dress?: string;
  };
  favoriteColors: string[];
  favoriteStyles: string[];
  wardrobe: WardrobeItem[];
  stylingHistory: StylingSession[];
  preferences: {
    sustainabilityImportant: boolean;
    preferredBrands: string[];
    avoidBrands: string[];
  };
}

export interface WardrobeItem {
  id: string;
  name: string;
  category: string;
  color: string;
  image?: string;
  brand?: string;
  purchaseDate?: Date;
}

export interface StylingSession {
  id: string;
  date: Date;
  occasion: string;
  conversation: string;
  recommendations: string[];
  saved: boolean;
}

interface StyleProfileStore {
  profile: StyleProfile | null;
  setProfile: (profile: StyleProfile) => void;
  updatePreferences: (prefs: Partial<StyleProfile>) => void;
  addWardrobeItem: (item: WardrobeItem) => void;
  removeWardrobeItem: (itemId: string) => void;
  addStylingSession: (session: StylingSession) => void;
  getStylingHistory: () => StylingSession[];
}

export const useStyleProfileStore = create<StyleProfileStore>((set, get) => ({
  profile: null,

  setProfile: (profile) => set({ profile }),

  updatePreferences: (prefs) =>
    set((state) => ({
      profile: state.profile
        ? {
            ...state.profile,
            ...prefs,
          }
        : null,
    })),

  addWardrobeItem: (item) =>
    set((state) => ({
      profile: state.profile
        ? {
            ...state.profile,
            wardrobe: [...state.profile.wardrobe, item],
          }
        : null,
    })),

  removeWardrobeItem: (itemId) =>
    set((state) => ({
      profile: state.profile
        ? {
            ...state.profile,
            wardrobe: state.profile.wardrobe.filter((item) => item.id !== itemId),
          }
        : null,
    })),

  addStylingSession: (session) =>
    set((state) => ({
      profile: state.profile
        ? {
            ...state.profile,
            stylingHistory: [session, ...state.profile.stylingHistory],
          }
        : null,
    })),

  getStylingHistory: () => {
    const profile = get().profile;
    return profile?.stylingHistory || [];
  },
}));
