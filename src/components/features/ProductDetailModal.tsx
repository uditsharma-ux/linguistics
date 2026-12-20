import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';
import type { Product } from '../../data/products';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { addToCart, toggleWishlist, wishlist } = useStylingStore();
  const isWishlisted = product ? wishlist.includes(product.id) : false;

  if (!product) return null;

  const handleAddToCart = () => {
    if (selectedSize && selectedColor) {
      addToCart({
        productId: product.id,
        quantity,
        size: selectedSize,
        color: selectedColor,
      });
      setSelectedSize('');
      setSelectedColor('');
      setQuantity(1);
      onClose();
    }
  };

  const images = product.images || [product.image];
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 max-w-2xl w-full max-h-[90vh] overflow-y-auto z-50 bg-ivory rounded-lg shadow-2xl"
          >
            {/* Close Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="absolute top-4 right-4 z-10 text-text-primary hover:text-burgundy transition text-2xl font-bold"
            >
              ✕
            </motion.button>

            <div className="p-6 md:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Images */}
                <motion.div className="space-y-4">
                  <motion.div
                    layoutId={`product-${product.id}`}
                    className="relative overflow-hidden rounded-lg bg-gray-100 aspect-square"
                  >
                    <motion.img
                      key={currentImageIndex}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.3 }}
                      src={images[currentImageIndex]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {discount > 0 && (
                      <div className="absolute top-4 left-4 bg-burgundy text-ivory px-3 py-1 rounded-full font-bold text-sm">
                        -{discount}%
                      </div>
                    )}
                  </motion.div>

                  {/* Thumbnails */}
                  <div className="flex gap-2">
                    {images.map((img, idx) => (
                      <motion.button
                        key={idx}
                        whileHover={{ scale: 1.05 }}
                        onClick={() => setCurrentImageIndex(idx)}
                        className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                          idx === currentImageIndex
                            ? 'border-burgundy'
                            : 'border-gray-200'
                        }`}
                      >
                        <img
                          src={img}
                          alt={`${product.name} ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </motion.button>
                    ))}
                  </div>
                </motion.div>

                {/* Details */}
                <motion.div className="space-y-6">
                  <div>
                    <motion.p className="text-sm text-text-secondary mb-2 uppercase tracking-wide">
                      {product.category}
                    </motion.p>
                    <h2 className="font-serif text-3xl text-text-primary mb-4">
                      {product.name}
                    </h2>

                    {/* Rating */}
                    <div className="flex items-center gap-2 mb-4">
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <span
                            key={i}
                            className={`text-sm ${
                              i < Math.floor(product.rating)
                                ? 'text-burgundy'
                                : 'text-gray-300'
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <span className="text-sm text-text-secondary">
                        ({product.reviews} reviews)
                      </span>
                    </div>

                    {/* Price */}
                    <div className="flex items-baseline gap-3 mb-6">
                      <span className="font-serif text-3xl text-text-primary">
                        ${product.price}
                      </span>
                      {product.originalPrice && (
                        <span className="text-lg text-text-secondary line-through">
                          ${product.originalPrice}
                        </span>
                      )}
                    </div>

                    <p className="text-text-secondary leading-relaxed mb-6">
                      {product.fullDescription}
                    </p>
                  </div>

                  {/* Sizes */}
                  <motion.div>
                    <label className="font-sans text-sm font-semibold text-text-primary mb-3 block uppercase">
                      Size
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {product.sizes.map((size) => (
                        <motion.button
                          key={size}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedSize(size)}
                          className={`py-3 rounded-lg font-semibold text-sm transition border-2 ${
                            selectedSize === size
                              ? 'border-burgundy bg-burgundy text-ivory'
                              : 'border-gray-200 text-text-primary hover:border-burgundy'
                          }`}
                        >
                          {size}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  {/* Colors */}
                  <motion.div>
                    <label className="font-sans text-sm font-semibold text-text-primary mb-3 block uppercase">
                      Color
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {product.colors.map((color) => (
                        <motion.button
                          key={color}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedColor(color)}
                          className={`py-3 rounded-lg font-semibold text-sm transition border-2 ${
                            selectedColor === color
                              ? 'border-burgundy bg-burgundy text-ivory'
                              : 'border-gray-200 text-text-primary hover:border-burgundy'
                          }`}
                        >
                          {color}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  {/* Quantity */}
                  <motion.div>
                    <label className="font-sans text-sm font-semibold text-text-primary mb-3 block uppercase">
                      Quantity
                    </label>
                    <div className="flex items-center gap-4">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-10 h-10 border border-gray-200 rounded-lg flex items-center justify-center hover:border-burgundy transition"
                      >
                        −
                      </motion.button>
                      <span className="font-semibold text-lg w-8 text-center">
                        {quantity}
                      </span>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-10 h-10 border border-gray-200 rounded-lg flex items-center justify-center hover:border-burgundy transition"
                      >
                        +
                      </motion.button>
                    </div>
                  </motion.div>

                  {/* Buttons */}
                  <div className="flex gap-3 pt-4">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={!selectedSize || !selectedColor}
                      onClick={handleAddToCart}
                      className="flex-1 py-4 bg-burgundy text-ivory rounded-lg font-semibold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Add to Cart
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => toggleWishlist(product.id)}
                      className={`w-14 h-14 rounded-lg border-2 flex items-center justify-center text-xl transition ${
                        isWishlisted
                          ? 'border-burgundy bg-burgundy text-ivory'
                          : 'border-gray-200 text-text-secondary hover:border-burgundy'
                      }`}
                    >
                      {isWishlisted ? '❤' : '🤍'}
                    </motion.button>
                  </div>

                  {/* Product Details */}
                  <motion.div className="border-t border-gray-200 pt-6 space-y-3">
                    <div>
                      <p className="text-sm text-text-secondary uppercase font-semibold mb-1">
                        Material
                      </p>
                      <p className="text-text-primary">{product.material}</p>
                    </div>
                    <div>
                      <p className="text-sm text-text-secondary uppercase font-semibold mb-2">
                        Care
                      </p>
                      <ul className="text-text-primary space-y-1">
                        {product.care.map((instruction, idx) => (
                          <li key={idx} className="text-sm">
                            • {instruction}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
