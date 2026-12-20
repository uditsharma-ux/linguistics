import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';

export const SearchBar: React.FC = () => {
  const [isFocused, setIsFocused] = useState(false);
  const { searchQuery, setSearchQuery } = useStylingStore();

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-8"
    >
      <motion.div
        animate={{
          boxShadow: isFocused
            ? '0 4px 20px rgba(88, 37, 45, 0.15)'
            : '0 1px 3px rgba(0, 0, 0, 0.1)',
        }}
        className="relative"
      >
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Search products, styles, occasions..."
          className="w-full px-6 py-4 bg-white border border-gray-200 rounded-lg font-sans focus:outline-none focus:border-burgundy transition"
        />
        <motion.span
          animate={{ opacity: isFocused ? 0.8 : 0.5 }}
          className="absolute right-6 top-1/2 -translate-y-1/2 text-text-secondary"
        >
          🔍
        </motion.span>
      </motion.div>
    </motion.div>
  );
};
