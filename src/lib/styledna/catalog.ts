/**
 * Sample catalogue: 20 garments photographed for the project.
 *
 * Attributes (colour, silhouette, formality…) were assigned by hand from the
 * photographs. Prices are illustrative sample prices in rupees, not a real
 * retailer's. `colorName` is the colour actually visible in the primary photo —
 * the older product data listed a different first colour for several pieces
 * (e.g. the burgundy silk dress was listed as "Black"), which would have made
 * every explanation wrong.
 */
import type { Garment } from './types';

const img = (slug: string): { image: string; images: string[] } => ({
  image: `/images/garment-${slug}-primary.jpg`,
  images: [
    `/images/garment-${slug}-primary.jpg`,
    `/images/garment-${slug}-alt1.jpg`,
    `/images/garment-${slug}-alt2.jpg`,
  ],
});

export const CATALOG: readonly Garment[] = [
  {
    id: 'g-ballet-flats', name: 'Ballet Flats', slot: 'shoes', colorName: 'Black',
    tones: ['noir'], silhouette: 'tailored', fit: 'fitted', formality: 3,
    occasions: ['work', 'evening', 'travel', 'celebration'], aesthetics: ['classic', 'romantic', 'minimal'],
    material: 'Leather', priceInr: 1499, ...img('ballet-flats'),
  },
  {
    id: 'g-cardigan', name: 'Knit Cardigan', slot: 'layer', colorName: 'Charcoal',
    tones: ['noir'], silhouette: 'fluid', fit: 'regular', formality: 3,
    occasions: ['work', 'weekend', 'travel'], aesthetics: ['quiet-luxury', 'classic', 'minimal'],
    material: 'Wool and cashmere blend', priceInr: 1999, ...img('cardigan'),
  },
  {
    id: 'g-cashmere-sweater', name: 'Cashmere Sweater', slot: 'top', colorName: 'Oatmeal',
    tones: ['sand'], silhouette: 'voluminous', fit: 'relaxed', formality: 3,
    occasions: ['work', 'weekend', 'travel'], aesthetics: ['quiet-luxury', 'minimal', 'classic'],
    material: 'Cashmere', priceInr: 3999, ...img('cashmere-sweater'),
  },
  {
    id: 'g-denim-jeans', name: 'Wide-Leg Jeans', slot: 'bottom', colorName: 'Dark indigo',
    tones: ['indigo'], silhouette: 'voluminous', fit: 'relaxed', formality: 2,
    occasions: ['weekend', 'travel'], aesthetics: ['minimal', 'edgy'],
    material: 'Organic cotton denim', priceInr: 1799, beltLoops: true, ...img('denim-jeans'),
  },
  {
    id: 'g-leather-belt', name: 'Leather Belt', slot: 'accessory', colorName: 'Black',
    tones: ['noir'], silhouette: 'tailored', fit: 'regular', formality: 3,
    occasions: ['work', 'evening', 'celebration', 'weekend'], aesthetics: ['classic', 'minimal', 'quiet-luxury'],
    material: 'Leather', priceInr: 799, ...img('leather-belt'),
  },
  {
    id: 'g-linen-blazer', name: 'Linen Blazer', slot: 'layer', colorName: 'Natural linen',
    tones: ['sand'], silhouette: 'tailored', fit: 'relaxed', formality: 3,
    occasions: ['work', 'celebration', 'weekend'], aesthetics: ['quiet-luxury', 'classic', 'minimal'],
    material: 'Linen and cotton', priceInr: 3299, ...img('linen-blazer'),
  },
  {
    id: 'g-linen-pants', name: 'Linen Drawstring Trousers', slot: 'bottom', colorName: 'Natural linen',
    tones: ['sand'], silhouette: 'fluid', fit: 'relaxed', formality: 2,
    occasions: ['weekend', 'travel'], aesthetics: ['minimal', 'quiet-luxury'],
    material: 'Linen', priceInr: 1599, ...img('linen-pants'),
  },
  {
    id: 'g-maxi-skirt', name: 'Pleated Maxi Skirt', slot: 'bottom', colorName: 'Black',
    tones: ['noir'], silhouette: 'fluid', fit: 'regular', formality: 3,
    occasions: ['evening', 'celebration', 'work'], aesthetics: ['romantic', 'minimal', 'classic'],
    material: 'Viscose', priceInr: 1499, ...img('maxi-skirt'),
  },
  {
    id: 'g-moto-jacket', name: 'Leather Moto Jacket', slot: 'layer', colorName: 'Black',
    tones: ['noir'], silhouette: 'tailored', fit: 'fitted', formality: 2,
    occasions: ['evening', 'weekend'], aesthetics: ['edgy'],
    material: 'Lamb leather', priceInr: 5499, ...img('moto-jacket'),
  },
  {
    id: 'g-polo-shirt', name: 'Piqué Polo', slot: 'top', colorName: 'Cream',
    tones: ['ivory'], silhouette: 'tailored', fit: 'regular', formality: 2,
    occasions: ['work', 'weekend', 'travel'], aesthetics: ['quiet-luxury', 'classic', 'minimal'],
    material: 'Cotton piqué', priceInr: 699, ...img('polo-shirt'),
  },
  {
    id: 'g-silk-camisole', name: 'Silk Camisole', slot: 'top', colorName: 'Champagne',
    tones: ['ivory'], silhouette: 'fluid', fit: 'regular', formality: 4,
    occasions: ['evening', 'celebration'], aesthetics: ['romantic', 'minimal', 'quiet-luxury'],
    material: 'Silk charmeuse', priceInr: 1299, ...img('silk-camisole'),
  },
  {
    id: 'g-silk-dress', name: 'Silk Slip Dress', slot: 'dress', colorName: 'Burgundy',
    tones: ['burgundy'], silhouette: 'fluid', fit: 'regular', formality: 4,
    occasions: ['evening', 'celebration'], aesthetics: ['romantic', 'quiet-luxury'],
    material: 'Satin charmeuse', priceInr: 3499, ...img('silk-dress'),
  },
  {
    id: 'g-striped-tee', name: 'Striped Long-Sleeve Tee', slot: 'top', colorName: 'Navy and cream',
    tones: ['indigo', 'ivory'], silhouette: 'tailored', fit: 'regular', formality: 1,
    occasions: ['weekend', 'travel'], aesthetics: ['classic', 'minimal'],
    material: 'Cotton jersey', priceInr: 799, ...img('striped-tee'),
  },
  {
    id: 'g-tailored-shorts', name: 'Tailored Shorts', slot: 'bottom', colorName: 'Black',
    tones: ['noir'], silhouette: 'tailored', fit: 'regular', formality: 2,
    occasions: ['weekend', 'travel'], aesthetics: ['minimal', 'classic'],
    material: 'Wool blend', priceInr: 1199, beltLoops: true, ...img('tailored-shorts'),
  },
  {
    id: 'g-trench-coat', name: 'Belted Trench Coat', slot: 'layer', colorName: 'Camel',
    tones: ['sand'], silhouette: 'tailored', fit: 'regular', formality: 3,
    occasions: ['work', 'travel', 'weekend', 'evening'], aesthetics: ['classic', 'quiet-luxury'],
    material: 'Cotton gabardine', priceInr: 4999, ...img('trench-coat'),
  },
  {
    id: 'g-trousers', name: 'Pleated Wide Trousers', slot: 'bottom', colorName: 'Charcoal',
    tones: ['noir'], silhouette: 'tailored', fit: 'relaxed', formality: 4,
    occasions: ['work', 'evening', 'celebration'], aesthetics: ['quiet-luxury', 'classic', 'minimal'],
    material: 'Wool blend', priceInr: 1999, beltLoops: true, ...img('trousers'),
  },
  {
    id: 'g-white-shirt', name: 'Poplin Shirt', slot: 'top', colorName: 'White',
    tones: ['ivory'], silhouette: 'tailored', fit: 'regular', formality: 4,
    occasions: ['work', 'evening', 'celebration'], aesthetics: ['classic', 'minimal', 'quiet-luxury'],
    material: 'Cotton poplin', priceInr: 1299, ...img('white-shirt'),
  },
  {
    id: 'g-white-sneakers', name: 'White Leather Sneakers', slot: 'shoes', colorName: 'White',
    tones: ['ivory'], silhouette: 'tailored', fit: 'regular', formality: 2,
    occasions: ['weekend', 'travel'], aesthetics: ['minimal'],
    material: 'Leather', priceInr: 2499, ...img('white-sneakers'),
  },
  {
    id: 'g-wool-coat', name: 'Oversized Wool Coat', slot: 'layer', colorName: 'Burgundy',
    tones: ['burgundy'], silhouette: 'voluminous', fit: 'relaxed', formality: 4,
    occasions: ['work', 'evening', 'celebration', 'travel'], aesthetics: ['quiet-luxury', 'classic'],
    material: 'Wool and cashmere blend', priceInr: 5999, ...img('wool-coat'),
  },
  {
    id: 'g-wool-turtleneck', name: 'Merino Turtleneck', slot: 'top', colorName: 'Cream',
    tones: ['ivory'], silhouette: 'tailored', fit: 'fitted', formality: 3,
    occasions: ['work', 'evening', 'weekend'], aesthetics: ['quiet-luxury', 'minimal', 'classic'],
    material: 'Merino wool', priceInr: 1899, ...img('wool-turtleneck'),
  },
];

const BY_ID = new Map(CATALOG.map((g) => [g.id, g]));

export const getGarment = (id: string): Garment | undefined => BY_ID.get(id);

/** The four editorial flat-lay photographs, used as mood imagery. */
export const EDITORIAL_LOOKS = [
  { id: 'business-casual', title: 'Business casual', image: '/images/outfit-business-casual.jpg', thumb: '/images/thumb-outfit-business-casual.jpg' },
  { id: 'evening', title: 'Evening', image: '/images/outfit-evening.jpg', thumb: '/images/thumb-outfit-evening.jpg' },
  { id: 'layered', title: 'Layered', image: '/images/outfit-layered.jpg', thumb: '/images/thumb-outfit-layered.jpg' },
  { id: 'weekend', title: 'Weekend', image: '/images/outfit-weekend.jpg', thumb: '/images/thumb-outfit-weekend.jpg' },
] as const;
