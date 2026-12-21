import React from 'react';
import { useAtelierStore } from '../../store/atelierStore';
import { OutfitResult } from './OutfitResult';

export const IMAGE_OUTFIT_MESSAGE = 'Outfit generated from your image!';

export const OutfitCanvas: React.FC = () => {
  const outfitResults = useAtelierStore((s) => s.outfitResults);
  const composing = useAtelierStore((s) => s.pendingRequests > 0);
  const setSelectedOutfitId = useAtelierStore((s) => s.setSelectedOutfitId);

  const handleSwapGarment = (outfitId: string, newGarmentId: string) => {
    // Find the outfit and replace the garment with the selected alternative
    const outfit = outfitResults.find((o) => o.id === outfitId);
    if (!outfit) return;

    // Find which garment is being replaced by looking for a garment with this id or an alternative with this id
    const targetGarmentIndex = outfit.garments.findIndex(
      (g) => g.id === newGarmentId || g.alternatives?.some((alt) => alt.id === newGarmentId)
    );

    if (targetGarmentIndex === -1) return;

    // If the new ID is an alternative, find and use it
    const currentGarment = outfit.garments[targetGarmentIndex];
    const newGarment =
      currentGarment.alternatives?.find((alt) => alt.id === newGarmentId) ||
      outfit.garments.find((g) => g.id === newGarmentId);

    if (!newGarment) return;

    // Replace the garment in the outfit
    const updatedGarments = [...outfit.garments];
    updatedGarments[targetGarmentIndex] = {
      ...newGarment,
      alternatives: undefined, // Don't carry over old alternatives
    };

    // Create updated outfit and add it
    const updatedOutfit: typeof outfit = {
      ...outfit,
      garments: updatedGarments,
    };

    useAtelierStore.getState().addOutfitResult(updatedOutfit);
    useAtelierStore.getState().setSelectedOutfitId(updatedOutfit.id);
  };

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
              <OutfitResult
                outfit={outfit}
                onSave={(o) => setSelectedOutfitId(o.id)}
                onSwap={(garmentId) => handleSwapGarment(outfit.id, garmentId)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OutfitCanvas;
