import React from 'react';
import { useAtelierStore } from '../../store/atelierStore';
import { OutfitResult } from './OutfitResult';

export const IMAGE_OUTFIT_MESSAGE = 'Outfit generated from your image!';

export const OutfitCanvas: React.FC = () => {
  const outfitResults = useAtelierStore((s) => s.outfitResults);
  const composing = useAtelierStore((s) => s.pendingRequests > 0);
  const setSelectedOutfitId = useAtelierStore((s) => s.setSelectedOutfitId);

  return (
    <div
      data-testid="outfit-canvas"
      className="h-full overflow-y-auto scroll-smooth px-6 py-8 md:px-14 md:py-12"
    >
      {composing && (
        <p
          role="status"
          data-testid="outfit-canvas-composing"
          className="m-0 mb-6 text-center text-[14px] text-burgundy-light"
        >
          Composing your look…
        </p>
      )}
      {outfitResults.length === 0 ? (
        <div
          data-testid="outfit-canvas-empty"
          className="flex h-full flex-col items-center justify-center gap-6 text-center"
        >
          <h2 className="m-0 font-serif text-[32px] font-medium text-ivory">
            Your Styling Canvas
          </h2>
          <p className="m-0 max-w-[360px] text-[14px] leading-[1.6] text-burgundy-light">
            Describe an occasion or a mood and your stylist will compose a complete look here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3xl">
          {outfitResults.map((outfit) => (
            <div key={outfit.id} className="flex flex-col gap-3">
              {outfit.sourceImageId && (
                <p
                  role="status"
                  data-testid="outfit-from-image"
                  className="m-0 text-[12px] uppercase tracking-[0.08em] text-burgundy-light"
                >
                  {IMAGE_OUTFIT_MESSAGE}
                </p>
              )}
              <OutfitResult outfit={outfit} onSave={(o) => setSelectedOutfitId(o.id)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OutfitCanvas;
