import { products } from '../data/products';
import type { GarmentCard } from '../store/atelierStore';

/** The catalogue pieces Claude may compose outfits from, as GarmentCards. */
export function getWardrobe(): GarmentCard[] {
  return products
    .filter((p) => p.inStock)
    .map((p) => ({
      id: p.id,
      type: p.category,
      name: p.name,
      specifications: `${p.colors[0] ?? 'Neutral'} · ${p.material}`,
      why: '',
      imageUrl: p.image,
    }));
}
