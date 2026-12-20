import React from 'react';
import { motion } from 'framer-motion';
import { HeadingMd, BodyMd, BodySm, Caption } from '../common/Typography';

interface RecommendationItem {
  id: string;
  name: string;
  items?: any[];
}

interface RecommendationsPanelProps {
  items: RecommendationItem[];
}

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({ items }) => {
  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="border-b border-gray-200 p-8 sticky top-0 bg-white"
      >
        <HeadingMd>Recommendations</HeadingMd>
        <Caption className="mt-2 text-text-secondary">
          AI-curated outfits based on your preferences
        </Caption>
      </motion.div>

      {/* Content */}
      <motion.div className="flex-1 overflow-y-auto p-8">
        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full flex items-center justify-center text-center"
          >
            <div className="text-text-secondary">
              <BodyMd className="mb-2">Start a conversation</BodyMd>
              <BodySm>Your styling recommendations will appear here</BodySm>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-8">
            {items.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="border border-gray-200 rounded-lg p-6"
              >
                <HeadingMd className="mb-4">{item.name}</HeadingMd>

                {/* Outfit Items Grid */}
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <motion.div
                      key={i}
                      whileHover={{ scale: 1.02 }}
                      className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-gray-400"
                    >
                      <span className="text-4xl">👔</span>
                    </motion.div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 px-4 py-2 bg-burgundy text-ivory rounded-lg text-sm font-medium"
                  >
                    Save
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-text-primary rounded-lg text-sm font-medium"
                  >
                    Regenerate
                  </motion.button>
                </div>

                {/* Explanation */}
                <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                  <Caption className="text-text-secondary mb-2">Why This Works</Caption>
                  <BodySm className="text-text-secondary">
                    This combination balances formal elements with modern styling, perfect for
                    versatile wear throughout the week.
                  </BodySm>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};
