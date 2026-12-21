import React from 'react';
import type { GarmentCard } from '../../store/atelierStore';

interface GarmentAlternativesProps {
  alternatives?: GarmentCard[];
  /** Called with the alternative's id when a thumbnail is clicked. */
  onSelect?: (alternativeId: string) => void;
}

const thumbClass =
  'block h-20 w-16 overflow-hidden rounded-[2px] border-2 border-transparent ' +
  'bg-gradient-to-br from-ivory to-gray-200 p-0 ' +
  'transition-[transform,border-color] duration-150 ease-out ' +
  'hover:scale-105 hover:border-burgundy focus-visible:scale-105 focus-visible:border-burgundy ' +
  'motion-reduce:transition-none motion-reduce:hover:scale-100';

export const GarmentAlternatives: React.FC<GarmentAlternativesProps> = ({ alternatives, onSelect }) => {
  if (!alternatives || alternatives.length === 0) return null;

  return (
    <ul aria-label="Alternatives" data-testid="garment-alternatives" className="flex flex-wrap gap-[3px] list-none m-0 p-0">
      {alternatives.map((alt) => (
        <li key={alt.id}>
          <button
            type="button"
            className={thumbClass}
            aria-label={`Swap to ${alt.name}`}
            title={alt.name}
            onClick={() => onSelect?.(alt.id)}
          >
            {alt.imageUrl && (
              <img src={alt.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
};

export default GarmentAlternatives;
