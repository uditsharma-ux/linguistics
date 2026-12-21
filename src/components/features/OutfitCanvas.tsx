import React from 'react';
import { useAtelierStore } from '../../store/atelierStore';
import { OutfitResult } from './OutfitResult';

export const OutfitCanvas: React.FC = () => {
  const outfitResults = useAtelierStore((s) => s.outfitResults);
  const setSelectedOutfitId = useAtelierStore((s) => s.setSelectedOutfitId);

  return (
    <div
      data-testid="outfit-canvas"
      className="h-full overflow-y-auto scroll-smooth px-6 py-8 md:px-14 md:py-12"
    >
      {outfitResults.length === 0 ? (
        <div
          data-testid="outfit-canvas-empty"
          className="flex h-full flex-col items-center justify-center gap-6 text-center"
        >
          <h2 className="m-0 font-serif text-[32px] font-medium text-gray-900">
            Your Styling Canvas
          </h2>
          <p className="m-0 max-w-[360px] text-[14px] leading-[1.6] text-gray-600">
            Describe an occasion or a mood and your stylist will compose a complete look here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3xl">
          {outfitResults.map((outfit) => (
            <OutfitResult
              key={outfit.id}
              outfit={outfit}
              onSave={(o) => setSelectedOutfitId(o.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default OutfitCanvas;
