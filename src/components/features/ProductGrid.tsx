import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';
import { products } from '../../data/products';
import { ProductCard } from './ProductCard';
import { AdvancedFilters, type FilterState } from './AdvancedFilters';

const categories = ['All', 'Blazers', 'Tops', 'Pants', 'Jackets', 'Dresses', 'Skirts'];

export interface ProductGridProps {
  onSelectProduct: (productId: string) => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ onSelectProduct }) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filters, setFilters] = useState<FilterState>({
    priceRange: [0, 500],
    rating: 0,
    sortBy: 'newest',
  });
  const { searchQuery } = useStylingStore();

  const filteredProducts = useMemo(() => {
    let result = products;

    // Category filter
    if (selectedCategory !== 'All') {
      result = result.filter((p) => p.category === selectedCategory);
    }

    // Search filter
    if (searchQuery) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Price filter
    result = result.filter(
      (p) => p.price >= filters.priceRange[0] && p.price <= filters.priceRange[1]
    );

    // Rating filter
    result = result.filter((p) => p.rating >= filters.rating);

    // Sort
    switch (filters.sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }

    return result;
  }, [selectedCategory, searchQuery, filters]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full"
    >
      {/* Filters */}
      <div className="mb-12 grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1">
          <AdvancedFilters onFilterChange={setFilters} />
        </div>

        <div className="md:col-span-3">
          {/* Category Filter */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-wrap gap-3"
          >
            {categories.map((category) => (
              <motion.button
                key={category}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCategory(category)}
                className={`px-6 py-2 rounded-full font-sans text-sm font-semibold transition-all ${
                  selectedCategory === category
                    ? 'bg-burgundy text-ivory'
                    : 'bg-white text-text-primary border border-gray-200 hover:border-burgundy'
                }`}
              >
                {category}
              </motion.button>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Results Count */}
      <motion.p className="text-text-secondary text-sm mb-6">
        Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
      </motion.p>

      {/* Products Grid */}
      {filteredProducts.length > 0 ? (
        <motion.div
          layout
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
        >
          {filteredProducts.map((product, index) => (
            <motion.div
              key={product.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <ProductCard
                product={product}
                index={index}
                onViewDetails={() => onSelectProduct(product.id)}
              />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <p className="font-serif text-2xl text-text-primary mb-2">No products found</p>
          <p className="text-text-secondary">Try adjusting your filters or search term</p>
        </motion.div>
      )}

      {/* Footer Spacing */}
      <div className="h-32" />
    </motion.div>
  );
};
