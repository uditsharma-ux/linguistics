const responseBank: { [key: string]: string[] } = {
  dinner: [
    "For a dinner date, I'd suggest a sophisticated palette: a fitted black or deep burgundy dress paired with minimal jewelry and a structured blazer...",
    "Evening elegance calls for timeless pieces. Consider a silk blouse in ivory with tailored trousers, or a classic little black dress with layered gold accessories.",
  ],
  'old-money': [
    "Old-money aesthetic is about understated elegance and heritage. Think neutral tones—cream, navy, olive—with classic cuts and quality fabrics...",
    "Channel quiet luxury with a cashmere sweater, tailored wool trousers, and leather loafers. The key is investing in timeless pieces over trends.",
  ],
  wardrobe: [
    "Let's audit what you have. Upload a few key pieces and I'll help you discover new outfit combinations you might not have considered...",
    "To maximize your wardrobe, focus on neutral bases and colorful accents. What colors dominate your current collection?",
  ],
  default: [
    "I love your style direction. Let me help you curate the perfect look. Can you tell me more about the occasion or the vibe you're going for?",
    "Let's explore your personal style together. I'll help you discover outfits that make you feel confident and beautiful.",
  ],
};

export const generateStylingResponse = async (prompt: string): Promise<string> => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 800));

  const lowerPrompt = prompt.toLowerCase();
  
  for (const [key, responses] of Object.entries(responseBank)) {
    if (lowerPrompt.includes(key)) {
      return responses[Math.floor(Math.random() * responses.length)];
    }
  }

  return responseBank.default[Math.floor(Math.random() * responseBank.default.length)];
};
