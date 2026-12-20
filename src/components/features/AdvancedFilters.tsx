import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface AdvancedFiltersProps {
  onFilterChange: (filters: FilterState) => void;
}

export interface FilterState {
  priceRange: [number, number];
  rating: number;
  sortBy: 'newest' | 'price-low' | 'price-high' | 'rating';
}

export const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({ onFilterChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    priceRange: [0, 500],
    rating: 0,
    sortBy: 'newest',
  });

  const handleFilterChange = (newFilters: Partial<FilterState>) => {
    const updated = { ...filters, ...newFilters };
    setFilters(updated);
    onFilterChange(updated);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-lg p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-serif text-lg font-semibold text-text-primary">
          Filters & Sort
        </h3>
        <motion.button
          whileHover={{ scale: 1.1 }}
          onClick={() => setIsOpen(!isOpen)}
          className="text-text-secondary hover:text-text-primary transition"
        >
          {isOpen ? '−' : '+'}
        </motion.button>
      </div>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="space-y-6"
        >
          {/* Sort By */}
          <div>
            <label className="font-sans text-sm font-semibold text-text-primary mb-3 block uppercase">
              Sort By
            </label>
            <select
              value={filters.sortBy}
              onChange={(e) =>
                handleFilterChange({
                  sortBy: e.target.value as FilterState['sortBy'],
                })
              }
              className="w-full px-4 py-2 border border-gray-200 rounded-lg font-sans text-sm focus:outline-none focus:border-burgundy"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>

          {/* Price Range */}
          <div>
            <label className="font-sans text-sm font-semibold text-text-primary mb-3 block uppercase">
              Price Range
            </label>
            <div className="space-y-3">
              <input
                type="range"
                min="0"
                max="500"
                value={filters.priceRange[1]}
                onChange={(e) =>
                  handleFilterChange({
                    priceRange: [0, parseInt(e.target.value)],
                  })
                }
                className="w-full"
              />
              <div className="flex justify-between text-sm text-text-secondary">
                <span>${filters.priceRange[0]}</span>
                <span>${filters.priceRange[1]}</span>
              </div>
            </div>
          </div>

          {/* Rating Filter */}
          <div>
            <label className="font-sans text-sm font-semibold text-text-primary mb-3 block uppercase">
              Minimum Rating
            </label>
            <div className="space-y-2">
              {[0, 3, 4, 4.5].map((rating) => (
                <motion.label
                  key={rating}
                  whileHover={{ scale: 1.02 }}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="rating"
                    value={rating}
                    checked={filters.rating === rating}
                    onChange={(e) =>
                      handleFilterChange({ rating: parseFloat(e.target.value) })
                    }
                    className="accent-burgundy"
                  />
                  <span className="text-sm text-text-primary">
                    {rating === 0 ? 'All' : `${rating}★ & up`}
                  </span>
                </motion.label>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};
