import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { products } from '../../data/products';
import { ProductCard } from './ProductCard';

const categories = ['All', 'Blazers', 'Tops', 'Pants', 'Jackets', 'Dresses', 'Skirts'];

export const ProductGrid: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredProducts =
    selectedCategory === 'All'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full"
    >
      {/* Category Filter */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-12 flex flex-wrap gap-3 justify-center"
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

      {/* Products Grid */}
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
            <ProductCard product={product} index={index} />
          </motion.div>
        ))}
      </motion.div>

      {/* Footer Spacing */}
      <div className="h-32" />
    </motion.div>
  );
};
