import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { OutfitResult as OutfitResultType } from '../../store/atelierStore';
import { useWardrobeStore } from '../../store/wardrobeStore';
import { GarmentEditorial } from './GarmentEditorial';
import { StylingRationale } from './StylingRationale';

interface OutfitResultProps {
  outfit: OutfitResultType;
  /** Called with the outfit when Save is clicked. */
  onSave?: (outfit: OutfitResultType) => void;
  /** Called with a garment id (or alternative id) when a swap is requested. */
  onSwap?: (garmentId: string) => void;
  onKeep?: (garmentId: string) => void;
}

export const OutfitResult: React.FC<OutfitResultProps> = ({ outfit, onSave, onSwap, onKeep }) => {
  const reduceMotion = useReducedMotion();
  const [saved, setSaved] = useState(false);
  const recordOutfit = useWardrobeStore((s) => s.recordOutfit);

  const handleSave = () => {
    recordOutfit(outfit);
    onSave?.(outfit);
    setSaved(true);
  };

  return (
    <motion.article
      data-testid="outfit-result"
      aria-label={outfit.title}
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.5, ease: 'easeOut' }}
      className="flex flex-col gap-10"
    >
      <header className="flex flex-col gap-2">
        <p className="m-0 text-label font-semibold uppercase tracking-[0.08em] text-gray-600">
          {outfit.category}
        </p>
        <motion.h2
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.4 }}
          className="m-0 font-serif text-[32px] font-medium leading-[1.1] text-gray-900 md:text-[48px]"
        >
          {outfit.title}
        </motion.h2>
        <p className="m-0 mt-3 text-[14px] text-gray-600">{outfit.description}</p>
      </header>

      <div data-testid="outfit-garments" className="flex flex-col gap-12">
        {outfit.garments.map((garment) => (
          <GarmentEditorial
            key={garment.id}
            garment={garment}
            onSwap={onSwap ?? (() => {})}
            onKeep={onKeep}
          />
        ))}
      </div>

      <div className="border-t border-gray-200 pt-lg">
        <StylingRationale text={outfit.rationale} />
      </div>

      <button
        type="button"
        onClick={handleSave}
        className="w-full rounded-[2px] border border-burgundy bg-burgundy px-4 py-[14px] text-label font-semibold uppercase tracking-[0.08em] text-ivory transition-colors duration-150 ease-out hover:border-burgundy-dark hover:bg-burgundy-dark motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy"
      >
        {saved ? 'Saved to Wardrobe' : 'Save This Look'}
      </button>
    </motion.article>
  );
};

export default OutfitResult;
