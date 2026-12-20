import React from 'react';
import { motion } from 'framer-motion';
import type { Product } from '../../data/products';

interface ProductCardProps {
  product: Product;
  index: number;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, index }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      whileHover={{ y: -8 }}
      className="group cursor-pointer"
    >
      <div className="relative overflow-hidden rounded-sm bg-white border border-gray-200">
        {/* Image Container */}
        <motion.div
          className="relative h-80 overflow-hidden bg-gray-100"
          whileHover={{ scale: 1.05 }}
          transition={{ duration: 0.4 }}
        >
          <motion.img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
            initial={{ scale: 1 }}
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.5 }}
          />
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileHover={{ opacity: 1, x: 0 }}
            className="absolute top-4 left-4 bg-burgundy text-ivory px-3 py-1 rounded-full text-xs font-semibold"
          >
            {product.category}
          </motion.div>
        </motion.div>

        {/* Product Info */}
        <motion.div
          className="p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: index * 0.1 + 0.2 }}
        >
          <h3 className="font-serif text-lg text-text-primary mb-2 line-clamp-2">
            {product.name}
          </h3>
          <p className="text-sm text-text-secondary mb-4 line-clamp-1">
            {product.description}
          </p>

          {/* Rating */}
          <div className="flex items-center gap-2 mb-4">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={`text-xs ${i < Math.floor(product.rating) ? '★' : '☆'} ${
                    i < Math.floor(product.rating) ? 'text-burgundy' : 'text-gray-300'
                  }`}
                >
                  ★
                </span>
              ))}
            </div>
            <span className="text-xs text-text-secondary">({product.reviews})</span>
          </div>

          {/* Price and Stock */}
          <div className="flex items-center justify-between">
            <span className="font-serif text-2xl text-text-primary">
              ${product.price}
            </span>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-burgundy text-ivory rounded-sm font-sans text-sm font-semibold transition-colors hover:bg-opacity-90"
            >
              View
            </motion.button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
