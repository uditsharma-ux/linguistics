/**
 * Demo outfit data for testing without an API key.
 * Returns realistic outfit recommendations based on input keywords.
 */
import type { OutfitResult } from '../../store/atelierStore';
import type { StyleContext } from '../../types/ai';

export const DEMO_OUTFITS: Record<string, OutfitResult> = {
  evening: {
    id: 'demo-evening-1',
    category: 'Evening · Sophisticated · Delhi',
    title: 'Black Trousers Elegance',
    description: 'A minimal, sophisticated evening look balancing your black trousers with timeless layers.',
    garments: [
      {
        id: 'demo-g1',
        type: 'Bottom',
        name: 'Black Tailored Trousers',
        specifications: 'Black · 100% Wool',
        why: 'Your chosen foundation. Tailored fit ensures polish and comfort for a dinner date.',
        imageUrl: '/images/garment-tailored-trousers-primary.jpg',
        alternatives: [
          {
            id: 'alt-g1-1',
            type: 'Bottom',
            name: 'Navy Tailored Trousers',
            specifications: 'Navy · 100% Wool',
            why: 'Professional navy maintains sophistication with a subtle color variation.',
            imageUrl: '/images/garment-tailored-trousers-alt1.jpg',
          },
        ],
      },
      {
        id: 'demo-g2',
        type: 'Base Layer',
        name: 'Ivory Silk Blouse',
        specifications: 'Ivory · 100% Silk',
        why: 'Minimal elegance. Ivory creates contrast against black and reads as sophisticated and refined.',
        imageUrl: '/images/garment-silk-blouse-primary.jpg',
        alternatives: [
          {
            id: 'alt-g2-1',
            type: 'Base Layer',
            name: 'Cream Linen Shirt',
            specifications: 'Cream · 100% Linen',
            why: 'Breathable alternative with natural texture.',
            imageUrl: '/images/garment-shirt-primary.jpg',
          },
          {
            id: 'alt-g2-2',
            type: 'Base Layer',
            name: 'White Cotton Shirt',
            specifications: 'White · 100% Cotton',
            why: 'Crisp white for maximum contrast and clarity.',
            imageUrl: '/images/garment-shirt-alt1.jpg',
          },
        ],
      },
      {
        id: 'demo-g3',
        type: 'Layer',
        name: 'Charcoal Blazer',
        specifications: 'Charcoal · Wool blend',
        why: 'Structured tailoring adds polish without overwhelming the simplicity you requested.',
        imageUrl: '/images/garment-blazer-primary.jpg',
        alternatives: [
          {
            id: 'alt-g3-1',
            type: 'Layer',
            name: 'Cardigan',
            specifications: 'Natural · Wool-cashmere blend',
            why: 'Softer silhouette for a less formal take.',
            imageUrl: '/images/garment-cardigan-primary.jpg',
          },
        ],
      },
      {
        id: 'demo-g4',
        type: 'Footwear',
        name: 'Ballet Flats',
        specifications: 'Black · 100% Leather',
        why: 'Minimal footwear keeps the aesthetic understated. Comfortable for a full evening.',
        imageUrl: '/images/garment-ballet-flats-primary.jpg',
        alternatives: [
          {
            id: 'alt-g4-1',
            type: 'Footwear',
            name: 'Heeled Pumps',
            specifications: 'Black · Leather',
            why: 'For more formal occasions.',
            imageUrl: '/images/garment-pumps-primary.jpg',
          },
        ],
      },
    ],
    rationale: 'This look honors your black trousers as the anchor while maintaining the sophisticated, minimal aesthetic you requested. The ivory blouse provides textural interest and contrast, while the charcoal blazer adds structure and polish. Ballet flats keep the overall effect refined without formal rigidity—appropriate for Delhi\'s climate and a dinner date that values ease.',
  },

  meeting: {
    id: 'demo-meeting-1',
    category: 'Work · Professional · Smart-Casual',
    title: 'Business Meeting Ready',
    description: 'Professional and polished for important conversations.',
    garments: [
      {
        id: 'demo-g5',
        type: 'Bottom',
        name: 'Navy Tailored Trousers',
        specifications: 'Navy · 100% Wool',
        why: 'Navy is professional and versatile. Tailored fit projects confidence.',
        imageUrl: '/images/garment-tailored-trousers-primary.jpg',
      },
      {
        id: 'demo-g6',
        type: 'Top',
        name: 'Cream Linen Shirt',
        specifications: 'Cream · 100% Linen',
        why: 'Breathable and refined. Pairs well with navy for a classic smart-casual look.',
        imageUrl: '/images/garment-shirt-primary.jpg',
      },
      {
        id: 'demo-g7',
        type: 'Layer',
        name: 'Cardigan',
        specifications: 'Natural · Wool-cashmere blend',
        why: 'Adds warmth and sophistication. Easy to remove if the meeting room is warm.',
        imageUrl: '/images/garment-cardigan-primary.jpg',
      },
    ],
    rationale: 'Professional without being formal. The navy and cream palette is timeless and conveys competence. The cardigan offers flexibility for temperature and an extra layer of polish.',
  },

  weekend: {
    id: 'demo-weekend-1',
    category: 'Weekend · Casual · Relaxed',
    title: 'Easy Sophistication',
    description: 'Comfortable yet intentional for leisure time.',
    garments: [
      {
        id: 'demo-g8',
        type: 'Bottom',
        name: 'Linen Shorts',
        specifications: 'Natural · 100% Linen',
        why: 'Breathable and effortless. Elevated by quality fabric and fit.',
        imageUrl: '/images/garment-shorts-primary.jpg',
      },
      {
        id: 'demo-g9',
        type: 'Top',
        name: 'T-Shirt',
        specifications: 'Cream · 100% Cotton',
        why: 'Simple base. Quality cotton ensures it reads as intentional, not casual.',
        imageUrl: '/images/garment-tshirt-primary.jpg',
      },
      {
        id: 'demo-g10',
        type: 'Accessories',
        name: 'Linen Overshirt',
        specifications: 'Sage · 100% Linen',
        why: 'Layering piece. Ties the look together and adds color subtly.',
        imageUrl: '/images/garment-overshirt-primary.jpg',
      },
    ],
    rationale: 'Weekend ease without sacrificing intention. Linen fabric elevates the casual silhouettes. Colors are soft and harmonious.',
  },
};

export function generateDemoStyleContext(message: string): StyleContext {
  const lower = message.toLowerCase();

  return {
    occasion: lower.includes('dinner') ? 'Dinner date'
             : lower.includes('work') || lower.includes('meeting') ? 'Work meeting'
             : lower.includes('weekend') ? 'Weekend brunch'
             : lower.includes('event') || lower.includes('evening') ? 'Evening event'
             : 'Casual styling',
    mood: lower.includes('elegant') || lower.includes('sophisticated') ? 'Sophisticated'
         : lower.includes('casual') ? 'Relaxed'
         : lower.includes('professional') ? 'Professional'
         : 'Refined',
    bodyType: null,
    season: lower.includes('delhi') ? 'summer' : 'any',
    formality: lower.includes('dinner') || lower.includes('evening') ? 'formal'
              : lower.includes('work') || lower.includes('meeting') ? 'business'
              : 'smart-casual',
    colorPreferences: ['Neutral', 'Black', 'Ivory'],
    constraints: lower.includes('black') ? ['Black trousers as base'] : [],
    summary: 'Evening · Sophisticated · Minimal',
  };
}

export function generateDemoOutfitResult(context: StyleContext): OutfitResult {
  if (context.occasion?.toLowerCase().includes('dinner')) {
    return DEMO_OUTFITS.evening;
  } else if (context.occasion?.toLowerCase().includes('work') || context.occasion?.toLowerCase().includes('meeting')) {
    return DEMO_OUTFITS.meeting;
  } else if (context.occasion?.toLowerCase().includes('weekend')) {
    return DEMO_OUTFITS.weekend;
  }

  return DEMO_OUTFITS.evening; // Default
}
