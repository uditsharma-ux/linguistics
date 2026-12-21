export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface CartItem {
  productId: string;
  quantity: number;
  size?: string;
  color?: string;
}

export interface StylingState {
  messages: Message[];
  currentPrompt: string;
  isLoading: boolean;
  cart: CartItem[];
  wishlist: string[];
  searchQuery: string;
  uploadedImage?: string; // base64 or data URL
  occasion?: string; // styling occasion/context

  addMessage: (role: 'user' | 'assistant', content: string) => void;
  setCurrentPrompt: (prompt: string) => void;
  setIsLoading: (loading: boolean) => void;
  clearMessages: () => void;

  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateCartItem: (productId: string, quantity: number) => void;
  clearCart: () => void;

  toggleWishlist: (productId: string) => void;

  setSearchQuery: (query: string) => void;
  setUploadedImage: (image?: string) => void;
  setOccasion: (occasion?: string) => void;
}
