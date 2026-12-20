import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useStyleProfileStore } from '../../store/styleProfileStore';
import { HeadingMd, BodyMd, BodySm, Caption } from '../common/Typography';

export const StyleProfilePanel: React.FC = () => {
  const { profile } = useStyleProfileStore();
  const [isEditing, setIsEditing] = useState(false);

  if (!profile) {
    return (
      <div className="p-8 text-center text-text-secondary">
        <BodyMd>No style profile yet</BodyMd>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="border border-gray-200 rounded-lg p-8"
    >
      <div className="flex items-center justify-between mb-6">
        <HeadingMd>Your Style Profile</HeadingMd>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsEditing(!isEditing)}
          className="px-4 py-2 bg-burgundy text-ivory rounded-lg text-sm font-medium"
        >
          {isEditing ? 'Save' : 'Edit'}
        </motion.button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Aesthetics */}
        <div>
          <Caption className="text-text-secondary mb-3">Aesthetics</Caption>
          <div className="flex flex-wrap gap-2">
            {profile.aesthetic.map((style) => (
              <motion.span
                key={style}
                whileHover={{ scale: 1.05 }}
                className="px-3 py-1 bg-burgundy/10 text-burgundy text-xs rounded-full font-medium"
              >
                {style}
              </motion.span>
            ))}
          </div>
        </div>

        {/* Budget */}
        <div>
          <Caption className="text-text-secondary mb-3">Budget Range</Caption>
          <BodySm className="font-medium">{profile.budget}</BodySm>
        </div>

        {/* Occasions */}
        <div className="col-span-2">
          <Caption className="text-text-secondary mb-3">Styling Occasions</Caption>
          <div className="flex flex-wrap gap-2">
            {profile.occasions.map((occasion) => (
              <motion.span
                key={occasion}
                className="px-3 py-1 bg-gold/10 text-gold text-xs rounded-full font-medium"
              >
                {occasion}
              </motion.span>
            ))}
          </div>
        </div>

        {/* Wardrobe Summary */}
        <div className="col-span-2 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <Caption className="text-text-secondary">Wardrobe Items</Caption>
            <motion.span
              className="inline-flex items-center justify-center w-6 h-6 bg-burgundy text-ivory text-xs font-bold rounded-full"
              whileHover={{ scale: 1.1 }}
            >
              {profile.wardrobe.length}
            </motion.span>
          </div>

          {profile.wardrobe.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {profile.wardrobe.slice(0, 4).map((item) => (
                <motion.div
                  key={item.id}
                  whileHover={{ scale: 1.05 }}
                  className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-2xl"
                >
                  👕
                </motion.div>
              ))}
            </div>
          ) : (
            <BodySm className="text-text-tertiary italic">Start adding items to your wardrobe</BodySm>
          )}
        </div>

        {/* Styling History */}
        <div className="col-span-2">
          <div className="flex items-center justify-between">
            <Caption className="text-text-secondary">Recent Styling Sessions</Caption>
            <motion.span
              className="inline-flex items-center justify-center w-6 h-6 bg-gold/20 text-gold text-xs font-bold rounded-full"
              whileHover={{ scale: 1.1 }}
            >
              {profile.stylingHistory.length}
            </motion.span>
          </div>
          {profile.stylingHistory.length === 0 && (
            <BodySm className="text-text-tertiary italic mt-3">
              Styling sessions will appear here
            </BodySm>
          )}
        </div>
      </div>

      {/* Preferred Brands */}
      {profile.preferences.preferredBrands.length > 0 && (
        <div className="mt-6 pt-6 border-t border-gray-200">
          <Caption className="text-text-secondary mb-3">Preferred Brands</Caption>
          <div className="flex flex-wrap gap-2">
            {profile.preferences.preferredBrands.map((brand) => (
              <span key={brand} className="text-xs text-text-secondary">
                {brand}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Sustainability */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <Caption className="text-text-secondary">Sustainability Focus</Caption>
          <motion.div
            animate={{
              opacity: profile.preferences.sustainabilityImportant ? 1 : 0.5,
            }}
            className="text-sm font-medium text-burgundy"
          >
            {profile.preferences.sustainabilityImportant ? '✓ Yes' : '○ Not prioritized'}
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};
