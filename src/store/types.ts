export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface StylingState {
  messages: Message[];
  currentPrompt: string;
  isLoading: boolean;
  addMessage: (role: 'user' | 'assistant', content: string) => void;
  setCurrentPrompt: (prompt: string) => void;
  setIsLoading: (loading: boolean) => void;
  clearMessages: () => void;
}
