import React, { useState } from 'react';
import type { OutfitResult } from '../../store/atelierStore';

interface SavedLookCardProps {
  outfit: OutfitResult;
  selected: boolean;
  removing?: boolean;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
}

const formatSaved = (d?: Date): string | null => {
  if (!d) return null;
  const date = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(date.getTime())) return null;
  return `Saved ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
};

const actionBtn =
  'rounded-[2px] border border-burgundy bg-white px-3 py-2 text-[12px] font-semibold text-burgundy ' +
  'transition-colors duration-150 ease-out motion-reduce:transition-none hover:bg-ivory ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy';

export const SavedLookCard: React.FC<SavedLookCardProps> = ({
  outfit,
  selected,
  removing = false,
  onLoad,
  onDelete,
}) => {
  const [loaded, setLoaded] = useState(false);
  const thumb = outfit.garments.find((g) => g.imageUrl)?.imageUrl;
  const saved = formatSaved(outfit.createdAt);
  const count = outfit.garments.length;

  return (
    <div
      role="listitem"
      data-testid="saved-look-card"
      data-selected={selected}
      data-removing={removing}
      aria-current={selected ? 'true' : undefined}
      className={
        'group relative overflow-hidden rounded-[2px] border bg-white ' +
        'transition-[opacity,box-shadow,border-color] duration-200 ease-out motion-reduce:transition-none hover:shadow-md ' +
        (selected ? 'border-2 border-burgundy ' : 'border-gray-200 ') +
        (removing ? 'opacity-0' : 'opacity-100')
      }
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`Select look: ${outfit.title}`}
        aria-pressed={selected}
        onClick={() => onLoad(outfit.id)}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onLoad(outfit.id);
          } else if (e.key === 'Delete') {
            e.preventDefault();
            onDelete(outfit.id);
          }
        }}
        className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
      >
        <div
          data-testid="saved-look-image-frame"
          className="relative aspect-[1] w-full overflow-hidden bg-gradient-to-br from-ivory to-gray-200"
        >
          {thumb && !loaded && (
            <div
              data-testid="saved-look-skeleton"
              className="absolute inset-0 animate-pulse bg-gray-200 motion-reduce:animate-none"
            />
          )}
          {thumb && (
            <img
              src={thumb}
              alt={outfit.title}
              loading="lazy"
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(true)}
              className={`h-full w-full object-cover transition-opacity duration-150 ${loaded ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
        </div>
        <div className="flex h-[60px] flex-col justify-center border-l-[3px] border-burgundy bg-white px-3">
          <h3 className="m-0 truncate text-[14px] font-semibold text-gray-900">{outfit.title}</h3>
          <p className="m-0 text-[11px] text-gray-600">
            {[saved, `${count} ${count === 1 ? 'item' : 'items'}`].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      {/* Actions: always visible on mobile, revealed on hover/focus from md up */}
      <div
        data-testid="saved-look-actions"
        className="absolute inset-x-0 top-0 flex aspect-[1] items-center justify-center gap-2 bg-black/60 opacity-100 transition-opacity duration-150 ease-out motion-reduce:transition-none pointer-events-none md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
      >
        <button
          type="button"
          aria-label="Load this look"
          onClick={() => onLoad(outfit.id)}
          className={`${actionBtn} pointer-events-auto`}
        >
          Load Look
        </button>
        <button
          type="button"
          aria-label="Delete this look"
          onClick={() => onDelete(outfit.id)}
          className={`${actionBtn} pointer-events-auto`}
        >
          Delete
        </button>
      </div>
    </div>
  );
};
