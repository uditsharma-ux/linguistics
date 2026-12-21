import React from 'react';
import { motion } from 'framer-motion';
import { useWardrobeStore, type OutfitHistoryEntry } from '../../store/wardrobeStore';
import { useAtelierStore } from '../../store/atelierStore';

export const WardrobeManagement: React.FC = () => {
  const { history, garments, forgetOutfit } = useWardrobeStore();
  const { addOutfitResult } = useAtelierStore();

  const handleReopenOutfit = (entry: OutfitHistoryEntry) => {
    // Find garments by ID and reconstruct outfit
    const outfit = {
      id: entry.outfitId,
      category: entry.category,
      title: entry.title,
      description: `Saved look from ${new Date(entry.savedAt).toLocaleDateString()}`,
      garments: entry.garmentIds
        .map((id) => garments[id])
        .filter((g) => g)
        .map((g) => ({
          id: g.id,
          type: g.type,
          name: g.name,
          specifications: `${g.color} · ${g.type}`,
          why: `Saved as part of "${entry.title}"`,
          imageUrl: g.imageUrl,
        })),
      rationale: `This look was saved on ${new Date(entry.savedAt).toLocaleDateString()}. It includes ${entry.garmentIds.length} pieces.`,
    };

    addOutfitResult(outfit);
  };

  const handleDeleteOutfit = (outfitId: string) => {
    if (confirm('Delete this saved look?')) {
      forgetOutfit(outfitId);
    }
  };

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16">
        <p className="text-sm text-gray-500">No saved outfits yet.</p>
        <p className="text-xs text-gray-400">Generate an outfit and click "Save This Look" to add to your wardrobe.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Saved Outfits ({history.length})</h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {history.map((entry) => (
          <motion.div
            key={entry.outfitId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-lg border border-gray-200 bg-white p-4 hover:shadow-md transition-shadow"
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h3 className="font-medium text-gray-900">{entry.title}</h3>
                <p className="text-xs text-gray-500">{entry.category}</p>
              </div>
              {entry.layered && (
                <span className="inline-block rounded-full bg-burgundy-light px-2 py-1 text-xs text-white">
                  Layered
                </span>
              )}
            </div>

            <p className="mb-3 text-sm text-gray-600">
              {entry.garmentIds.length} pieces • Saved {new Date(entry.savedAt).toLocaleDateString()}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleReopenOutfit(entry)}
                className="flex-1 rounded px-3 py-2 text-xs font-semibold text-burgundy border border-burgundy hover:bg-burgundy hover:text-white transition-colors"
              >
                Reopen
              </button>
              <button
                type="button"
                onClick={() => handleDeleteOutfit(entry.outfitId)}
                className="flex-1 rounded px-3 py-2 text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50 transition-colors"
              >
                Delete
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h3 className="mb-4 font-medium text-gray-900">Garment Library ({Object.keys(garments).length})</h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
          {Object.values(garments).map((garment) => (
            <div key={garment.id} className="text-center">
              {garment.imageUrl && (
                <img
                  src={garment.imageUrl}
                  alt={garment.name}
                  className="mb-2 aspect-[2/3] w-full object-cover rounded"
                />
              )}
              <p className="text-xs font-medium text-gray-900">{garment.name}</p>
              <p className="text-xs text-gray-500">{garment.color}</p>
              <p className="text-xs text-gray-400">Saved {garment.timesSaved}×</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
