import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeadingMd, BodyMd, BodySm, Caption } from '../common/Typography';
import { RecommendationsSkeleton } from '../common/SkeletonLoader';

interface RecommendationItem {
  id: string;
  name: string;
  items?: any[];
}

interface RecommendationsPanelProps {
  items: RecommendationItem[];
  isLoading?: boolean;
}

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({
  items,
  isLoading = false,
}) => {
  const [savedItems, setSavedItems] = useState<string[]>([]);

  const handleSave = (itemId: string) => {
    setSavedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="border-b border-gray-200 p-8 sticky top-0 bg-white z-10"
      >
        <HeadingMd>Recommendations</HeadingMd>
        <Caption className="mt-2 text-text-secondary">
          AI-curated outfits based on your preferences
        </Caption>
      </motion.div>

      {/* Content */}
      <motion.div
        className="flex-1 overflow-y-auto p-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        {isLoading ? (
          <RecommendationsSkeleton />
        ) : items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-full flex items-center justify-center text-center"
          >
            <div className="text-text-secondary max-w-xs">
              <BodyMd className="mb-2">Start a conversation</BodyMd>
              <BodySm>Tell me about your style and I'll create personalized recommendations</BodySm>
            </div>
          </motion.div>
        ) : (
          <motion.div
            className="space-y-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <AnimatePresence mode="popLayout">
              {items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{
                    delay: idx * 0.1,
                    duration: 0.4,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <HeadingMd className="mb-4">{item.name}</HeadingMd>

                  {/* Outfit Items Grid */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    {[1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 cursor-pointer hover:bg-gray-200 transition-colors"
                      >
                        <span className="text-4xl">👔</span>
                      </motion.div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 mb-6 pt-6 border-t border-gray-200">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSave(item.id)}
                      className={`flex-1 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                        savedItems.includes(item.id)
                          ? 'bg-burgundy text-ivory'
                          : 'bg-burgundy/10 text-burgundy border border-burgundy/20'
                      }`}
                    >
                      {savedItems.includes(item.id) ? '❤ Saved' : 'Save'}
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 px-4 py-3 border border-gray-300 text-text-primary rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                    >
                      Regenerate
                    </motion.button>
                  </div>

                  {/* Explanation */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 + 0.2 }}
                    className="p-4 bg-gray-50 rounded-lg"
                  >
                    <Caption className="text-text-secondary mb-2">Why This Works</Caption>
                    <BodySm className="text-text-secondary leading-relaxed">
                      This combination balances formal elegance with modern sensibility, perfect for
                      versatile wear throughout the week. Each piece complements your style profile.
                    </BodySm>
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};
