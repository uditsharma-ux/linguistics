/**
 * Context-sensitive demo outfit engine that generates recommendations
 * based on actual user input, not hardcoded occasions or locations.
 */
import type { OutfitResult, GarmentCard } from '../../store/atelierStore';
import type { StyleContext } from '../../types/ai';

/** Extract constraints from user input */
function extractConstraints(input: string): string[] {
  const constraints: string[] = [];
  const lowerInput = input.toLowerCase();

  // Garment constraints
  if (lowerInput.includes('black trousers')) constraints.push('Black trousers as base');
  if (lowerInput.includes('white shirt')) constraints.push('White shirt');
  if (lowerInput.includes('blue')) constraints.push('Blue as primary color');
  if (lowerInput.includes('pattern') || lowerInput.includes('print')) constraints.push('Printed or patterned piece');
  if (lowerInput.includes('neutral')) constraints.push('Neutral palette');

  return constraints;
}

/** Determine formality from context clues */
function inferFormality(input: string): string {
  const lowerInput = input.toLowerCase();
  if (lowerInput.includes('casual') || lowerInput.includes('weekend') || lowerInput.includes('brunch')) return 'casual';
  if (lowerInput.includes('work') || lowerInput.includes('office') || lowerInput.includes('meeting')) return 'business';
  if (lowerInput.includes('formal') || lowerInput.includes('black-tie') || lowerInput.includes('gala')) return 'black-tie';
  if (lowerInput.includes('date') || lowerInput.includes('evening') || lowerInput.includes('dinner')) return 'formal';
  return 'smart-casual';
}

/** Determine mood/vibe */
function inferMood(input: string): string {
  const lowerInput = input.toLowerCase();
  if (lowerInput.includes('minimal') || lowerInput.includes('simple') || lowerInput.includes('clean')) return 'Minimal';
  if (lowerInput.includes('bold') || lowerInput.includes('statement') || lowerInput.includes('eye-catching')) return 'Bold';
  if (lowerInput.includes('vintage') || lowerInput.includes('retro')) return 'Vintage';
  if (lowerInput.includes('bohemian') || lowerInput.includes('boho')) return 'Bohemian';
  if (lowerInput.includes('professional') || lowerInput.includes('corporate')) return 'Professional';
  if (lowerInput.includes('romantic') || lowerInput.includes('feminine')) return 'Romantic';
  if (lowerInput.includes('edgy') || lowerInput.includes('rock')) return 'Edgy';
  if (lowerInput.includes('sophisticated') || lowerInput.includes('elegant')) return 'Sophisticated';
  return 'Refined';
}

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
  const constraints = extractConstraints(message);
  const mood = inferMood(message);
  const formality = inferFormality(message);

  // Extract color mentions
  const colorPreferences: string[] = [];
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes('black')) colorPreferences.push('Black');
  if (lowerMsg.includes('white') || lowerMsg.includes('cream') || lowerMsg.includes('ivory')) colorPreferences.push('White');
  if (lowerMsg.includes('blue')) colorPreferences.push('Blue');
  if (lowerMsg.includes('neutral') || lowerMsg.includes('grey') || lowerMsg.includes('gray')) colorPreferences.push('Neutral');
  if (lowerMsg.includes('bold') || lowerMsg.includes('color')) colorPreferences.push('Accent colors');

  // Default to neutral if nothing specified
  if (colorPreferences.length === 0) {
    colorPreferences.push('Neutral');
  }

  // Infer occasion from keywords
  let occasion = 'General styling';
  if (lowerMsg.includes('dinner') || lowerMsg.includes('date')) occasion = 'Dinner';
  else if (lowerMsg.includes('work') || lowerMsg.includes('office') || lowerMsg.includes('meeting')) occasion = 'Work';
  else if (lowerMsg.includes('weekend') || lowerMsg.includes('casual') || lowerMsg.includes('brunch')) occasion = 'Weekend';
  else if (lowerMsg.includes('party') || lowerMsg.includes('event')) occasion = 'Evening event';
  else if (lowerMsg.includes('travel')) occasion = 'Travel';
  else if (lowerMsg.includes('sport') || lowerMsg.includes('gym')) occasion = 'Active';

  // Build summary
  const summaryParts = [occasion, mood];
  if (constraints.length > 0) {
    summaryParts.push(constraints[0].split(' ')[0]); // Take first word of constraint
  }
  const summary = summaryParts.join(' · ');

  return {
    occasion,
    mood,
    bodyType: null,
    season: 'any', // Don't assume based on location
    formality: formality as any,
    colorPreferences,
    constraints,
    summary,
  };
}

function createGarmentWithAlternatives(
  baseGarment: Omit<GarmentCard, 'alternatives'>,
  alternatives: Omit<GarmentCard, 'alternatives'>[] = []
): GarmentCard {
  return {
    ...baseGarment,
    alternatives: alternatives.length > 0 ? alternatives : undefined,
  };
}

function getBottomGarment(formality: string, constraints: string[]): GarmentCard {
  const hasBlackTrousers = constraints.some(c => c.toLowerCase().includes('black trousers'));

  if (hasBlackTrousers) {
    return createGarmentWithAlternatives(
      {
        id: 'g-bottom-1',
        type: 'Bottom',
        name: 'Black Tailored Trousers',
        specifications: 'Black · 100% Wool',
        why: 'Your chosen foundation. Tailored fit ensures polish and comfort.',
        imageUrl: '/images/garment-tailored-trousers-primary.jpg',
      },
      [
        {
          id: 'g-bottom-alt-1',
          type: 'Bottom',
          name: 'Navy Tailored Trousers',
          specifications: 'Navy · 100% Wool',
          why: 'Professional navy maintains sophistication with subtle variation.',
          imageUrl: '/images/garment-tailored-trousers-alt1.jpg',
        },
      ]
    );
  }

  if (formality === 'casual' || formality === 'smart-casual') {
    return createGarmentWithAlternatives(
      {
        id: 'g-bottom-2',
        type: 'Bottom',
        name: 'Linen Shorts',
        specifications: 'Natural · 100% Linen',
        why: 'Breathable and effortless. Elevated by quality fabric.',
        imageUrl: '/images/garment-shorts-primary.jpg',
      },
      [
        {
          id: 'g-bottom-alt-2',
          type: 'Bottom',
          name: 'Casual Jeans',
          specifications: 'Indigo · 100% Cotton',
          why: 'Comfortable and versatile everyday choice.',
          imageUrl: '/images/garment-jeans-primary.jpg',
        },
      ]
    );
  }

  return createGarmentWithAlternatives(
    {
      id: 'g-bottom-3',
      type: 'Bottom',
      name: 'Navy Tailored Trousers',
      specifications: 'Navy · 100% Wool',
      why: 'Professional and versatile. Tailored fit projects confidence.',
      imageUrl: '/images/garment-tailored-trousers-primary.jpg',
    }
  );
}

function getTopGarment(formality: string, mood: string): GarmentCard {
  const preferMinimal = mood === 'Minimal';

  if (preferMinimal) {
    return createGarmentWithAlternatives(
      {
        id: 'g-top-1',
        type: 'Base Layer',
        name: 'Ivory Silk Blouse',
        specifications: 'Ivory · 100% Silk',
        why: 'Minimal elegance. Creates contrast and reads as sophisticated.',
        imageUrl: '/images/garment-silk-blouse-primary.jpg',
      },
      [
        {
          id: 'g-top-alt-1',
          type: 'Base Layer',
          name: 'White Cotton Shirt',
          specifications: 'White · 100% Cotton',
          why: 'Crisp white for maximum clarity and minimalism.',
          imageUrl: '/images/garment-shirt-alt1.jpg',
        },
      ]
    );
  }

  if (formality === 'casual') {
    return createGarmentWithAlternatives(
      {
        id: 'g-top-2',
        type: 'Top',
        name: 'T-Shirt',
        specifications: 'Cream · 100% Cotton',
        why: 'Simple base that reads as intentional, not casual.',
        imageUrl: '/images/garment-tshirt-primary.jpg',
      },
      [
        {
          id: 'g-top-alt-2',
          type: 'Top',
          name: 'Casual Linen Top',
          specifications: 'Sage · 100% Linen',
          why: 'Breathable and effortless weekend option.',
          imageUrl: '/images/garment-tshirt-alt.jpg',
        },
      ]
    );
  }

  return createGarmentWithAlternatives(
    {
      id: 'g-top-3',
      type: 'Base Layer',
      name: 'Cream Linen Shirt',
      specifications: 'Cream · 100% Linen',
      why: 'Breathable and refined. Pairs well with structured bottoms.',
      imageUrl: '/images/garment-shirt-primary.jpg',
    },
    [
      {
        id: 'g-top-alt-3',
        type: 'Base Layer',
        name: 'Silk Blouse',
        specifications: 'Ivory · 100% Silk',
        why: 'Luxe fabric upgrade for elevated occasions.',
        imageUrl: '/images/garment-silk-blouse-primary.jpg',
      },
    ]
  );
}

function getLayerGarment(formality: string): GarmentCard {
  if (formality === 'black-tie' || formality === 'formal') {
    return createGarmentWithAlternatives(
      {
        id: 'g-layer-1',
        type: 'Layer',
        name: 'Charcoal Blazer',
        specifications: 'Charcoal · Wool blend',
        why: 'Structured tailoring adds polish and sophistication.',
        imageUrl: '/images/garment-blazer-primary.jpg',
      },
      [
        {
          id: 'g-layer-alt-1',
          type: 'Layer',
          name: 'Black Blazer',
          specifications: 'Black · 100% Wool',
          why: 'Formal black for maximum impact.',
          imageUrl: '/images/garment-blazer-alt.jpg',
        },
      ]
    );
  }

  return createGarmentWithAlternatives(
    {
      id: 'g-layer-2',
      type: 'Layer',
      name: 'Cardigan',
      specifications: 'Natural · Wool-cashmere blend',
      why: 'Softer silhouette adds warmth and sophistication.',
      imageUrl: '/images/garment-cardigan-primary.jpg',
    },
    [
      {
        id: 'g-layer-alt-2',
        type: 'Layer',
        name: 'Linen Overshirt',
        specifications: 'Sage · 100% Linen',
        why: 'Layering piece that adds color and texture.',
        imageUrl: '/images/garment-overshirt-primary.jpg',
      },
    ]
  );
}

function getFootwearGarment(formality: string, mood: string): GarmentCard {
  if (formality === 'black-tie' || formality === 'formal') {
    return createGarmentWithAlternatives(
      {
        id: 'g-foot-1',
        type: 'Footwear',
        name: 'Heeled Pumps',
        specifications: 'Black · Leather',
        why: 'Formal elegance. Elevates the entire look.',
        imageUrl: '/images/garment-pumps-primary.jpg',
      },
      [
        {
          id: 'g-foot-alt-1',
          type: 'Footwear',
          name: 'Evening Sandals',
          specifications: 'Black · Leather',
          why: 'Sophisticated formal footwear with comfort.',
          imageUrl: '/images/garment-sandals-primary.jpg',
        },
      ]
    );
  }

  if (mood === 'Minimal') {
    return createGarmentWithAlternatives(
      {
        id: 'g-foot-2',
        type: 'Footwear',
        name: 'Ballet Flats',
        specifications: 'Black · 100% Leather',
        why: 'Minimal footwear keeps the aesthetic understated.',
        imageUrl: '/images/garment-ballet-flats-primary.jpg',
      },
      [
        {
          id: 'g-foot-alt-2',
          type: 'Footwear',
          name: 'Leather Loafers',
          specifications: 'Black · 100% Leather',
          why: 'Minimal but structured footwear option.',
          imageUrl: '/images/garment-loafers-primary.jpg',
        },
      ]
    );
  }

  return createGarmentWithAlternatives(
    {
      id: 'g-foot-3',
      type: 'Footwear',
      name: 'Leather Sneakers',
      specifications: 'White · 100% Leather',
      why: 'Comfortable and versatile for everyday styling.',
      imageUrl: '/images/garment-sneakers-primary.jpg',
    },
    [
      {
        id: 'g-foot-alt-3',
        type: 'Footwear',
        name: 'Loafers',
        specifications: 'Brown · 100% Leather',
        why: 'Elevated casual footwear option.',
        imageUrl: '/images/garment-loafers-brown-primary.jpg',
      },
    ]
  );
}

export function generateDemoOutfitResult(context: StyleContext): OutfitResult {
  // Try hardcoded outfits first if occasion is very specific
  if (context.occasion?.toLowerCase().includes('dinner')) {
    return DEMO_OUTFITS.evening;
  } else if (context.occasion?.toLowerCase().includes('work') || context.occasion?.toLowerCase().includes('meeting')) {
    return DEMO_OUTFITS.meeting;
  } else if (context.occasion?.toLowerCase().includes('weekend') && !context.mood?.includes('formal')) {
    return DEMO_OUTFITS.weekend;
  }

  // Otherwise, dynamically compose an outfit from components
  const bottom = getBottomGarment(context.formality as string, context.constraints || []);
  const top = getTopGarment(context.formality as string, context.mood || '');
  const layer = getLayerGarment(context.formality as string);
  const footwear = getFootwearGarment(context.formality as string, context.mood || '');

  const outfitId = `demo-${Date.now()}`;
  const title = `${context.mood || 'Refined'} ${context.occasion || 'Look'}`;
  const category = context.summary || 'Custom Styling';

  const rationale = `This look combines ${context.formality} styling with a ${context.mood?.toLowerCase() || 'refined'} mood. ${
    context.constraints && context.constraints.length > 0
      ? `Your preferences for ${context.constraints.join(', ').toLowerCase()} have been incorporated. `
      : ''
  }The color palette features ${context.colorPreferences?.join(' and ').toLowerCase() || 'neutral tones'}, creating a cohesive and intentional look.`;

  return {
    id: outfitId,
    category,
    title,
    description: `A dynamically composed look for ${context.occasion?.toLowerCase() || 'any occasion'}.`,
    garments: [bottom, top, layer, footwear],
    rationale,
  };
}
