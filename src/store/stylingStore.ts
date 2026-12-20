import { create } from 'zustand';
import type { StylingState } from './types';

export const useStylingStore = create<StylingState>((set) => ({
  messages: [],
  currentPrompt: '',
  isLoading: false,
  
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
}));
