import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useAtelierStore } from '../../store/atelierStore';
import { SavedLookCard } from './SavedLookCard';
import { DeleteConfirmModal } from './DeleteConfirmModal';

export const FADE_OUT_MS = 200;

export const WardrobeGrid: React.FC = () => {
  const outfitResults = useAtelierStore((s) => s.outfitResults);
  const selectedOutfitId = useAtelierStore((s) => s.selectedOutfitId);
  const setSelectedOutfitId = useAtelierStore((s) => s.setSelectedOutfitId);
  const deleteOutfit = useAtelierStore((s) => s.deleteOutfit);
  const reduceMotion = useReducedMotion();

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // Newest first; entries without a timestamp keep insertion order, latest first.
  const sorted = useMemo(
    () =>
      outfitResults
        .map((o, i) => ({ o, i, t: o.createdAt ? new Date(o.createdAt).getTime() : 0 }))
        .sort((a, b) => b.t - a.t || b.i - a.i)
        .map((x) => x.o),
    [outfitResults],
  );

  const handleConfirm = useCallback(() => {
    const id = pendingDeleteId;
    setPendingDeleteId(null);
    if (!id) return;
    if (reduceMotion) {
      deleteOutfit(id);
      return;
    }
    setRemovingId(id);
    timer.current = setTimeout(() => {
      deleteOutfit(id);
      setRemovingId(null);
    }, FADE_OUT_MS);
  }, [pendingDeleteId, reduceMotion, deleteOutfit]);

  if (outfitResults.length === 0) {
    return (
      <div
        data-testid="wardrobe-empty"
        className="flex min-h-[240px] flex-col items-center justify-center gap-2 bg-ivory p-8 text-center"
      >
        <p className="m-0 text-[16px] font-medium text-gray-900">No saved looks yet</p>
        <p className="m-0 text-[12px] text-gray-600">
          Looks you save from the stylist will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-ivory p-4 md:p-6">
      <div
        role="list"
        aria-label="Saved outfit looks"
        data-testid="wardrobe-grid"
        className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
      >
        {sorted.map((outfit) => (
          <SavedLookCard
            key={outfit.id}
            outfit={outfit}
            selected={outfit.id === selectedOutfitId}
            removing={outfit.id === removingId}
            onLoad={setSelectedOutfitId}
            onDelete={setPendingDeleteId}
          />
        ))}
      </div>
      {pendingDeleteId && (
        <DeleteConfirmModal onConfirm={handleConfirm} onCancel={() => setPendingDeleteId(null)} />
      )}
    </div>
  );
};
