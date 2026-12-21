import { create } from 'zustand';
import type { StylingState } from './types';

export const useStylingStore = create<StylingState>((set) => ({
  messages: [],
  currentPrompt: '',
  isLoading: false,
  cart: [],
  wishlist: [],
  searchQuery: '',
  uploadedImage: undefined,
  occasion: undefined,

  addMessage: (role, content) =>
    set((state) => ({
      messages: [
        ...state.messages,
        {
          id: `msg-${Date.now()}`,
          role,
          content,
          timestamp: new Date(),
        },
      ],
    })),

  setCurrentPrompt: (prompt) => set({ currentPrompt: prompt }),

  setIsLoading: (loading) => set({ isLoading: loading }),

  clearMessages: () => set({ messages: [], currentPrompt: '' }),

  addToCart: (item) =>
    set((state) => {
      const existing = state.cart.find((c) => c.productId === item.productId && c.size === item.size && c.color === item.color);
      if (existing) {
        return {
          cart: state.cart.map((c) =>
            c.productId === item.productId && c.size === item.size && c.color === item.color
              ? { ...c, quantity: c.quantity + item.quantity }
              : c
          ),
        };
      }
      return { cart: [...state.cart, item] };
    }),

  removeFromCart: (productId) =>
    set((state) => ({
      cart: state.cart.filter((c) => c.productId !== productId),
    })),

  updateCartItem: (productId, quantity) =>
    set((state) => ({
      cart: state.cart.map((c) =>
        c.productId === productId ? { ...c, quantity } : c
      ),
    })),

  clearCart: () => set({ cart: [] }),

  toggleWishlist: (productId) =>
    set((state) => ({
      wishlist: state.wishlist.includes(productId)
        ? state.wishlist.filter((id) => id !== productId)
        : [...state.wishlist, productId],
    })),

  setSearchQuery: (query) => set({ searchQuery: query }),

  setUploadedImage: (image) => set({ uploadedImage: image }),

  setOccasion: (occasion) => set({ occasion }),
}));
