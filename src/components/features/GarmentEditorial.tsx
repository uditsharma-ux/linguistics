import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { GarmentCard } from '../../store/atelierStore';
import { GarmentAlternatives } from './GarmentAlternatives';

interface GarmentEditorialProps {
  garment: GarmentCard;
  /** Called with the garment id ("Try Alternative") or an alternative's id (thumbnail click). */
  onSwap: (garmentId: string) => void;
  /** Called with the garment id when "Keep It" is clicked. */
  onKeep?: (garmentId: string) => void;
}

const buttonBase =
  'flex-1 rounded-[2px] px-4 py-[10px] text-label font-semibold uppercase tracking-[0.08em] ' +
  'transition-colors duration-150 ease-out motion-reduce:transition-none ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy';

export const GarmentEditorial: React.FC<GarmentEditorialProps> = ({ garment, onSwap, onKeep }) => {
  const reduceMotion = useReducedMotion();

  return (
    <article
      data-testid="garment-editorial"
      className="grid grid-cols-1 gap-6 md:grid-cols-[3fr_2fr] md:gap-x-8 md:gap-y-4"
    >
      {/* Featured image */}
      <motion.div
        data-testid="garment-image-frame"
        whileHover={reduceMotion ? undefined : { y: -4 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className="aspect-[2.5/3] w-full overflow-hidden rounded-[2px] bg-gradient-to-br from-ivory to-gray-200 shadow-sm md:col-start-1"
      >
        {garment.imageUrl && (
          <img
            src={garment.imageUrl}
            alt={garment.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}
      </motion.div>

      {/* Details */}
      <div
        data-testid="garment-details"
        className="flex flex-col gap-6 md:col-start-2 md:row-span-3 md:row-start-1"
      >
        <p className="m-0 text-label font-semibold uppercase tracking-[0.08em] text-gray-600">
          {garment.type}
        </p>
        <h3 className="m-0 text-[16px] font-medium leading-tight text-gray-900">{garment.name}</h3>
        <p className="m-0 text-[12px] text-gray-600">{garment.specifications}</p>
        <div className="rounded-[2px] bg-gray-50 p-4">
          <p className="m-0 text-[13px] font-normal italic text-gray-700">{garment.why}</p>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex flex-col gap-3 sm:flex-row md:col-start-1">
        <button
          type="button"
          onClick={() => onSwap(garment.id)}
          className={`${buttonBase} border border-gray-400 bg-transparent text-gray-600 hover:border-burgundy hover:text-burgundy`}
        >
          Try Alternative
        </button>
        <button
          type="button"
          onClick={() => onKeep?.(garment.id)}
          className={`${buttonBase} border border-burgundy bg-burgundy text-ivory hover:border-burgundy-dark hover:bg-burgundy-dark`}
        >
          Keep It
        </button>
      </div>

      {/* Alternatives */}
      <div className="md:col-start-1">
        <GarmentAlternatives alternatives={garment.alternatives} onSelect={onSwap} />
      </div>
    </article>
  );
};

export default GarmentEditorial;
